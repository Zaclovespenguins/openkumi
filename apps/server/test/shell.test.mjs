// OPENKUMI_SHELL_E2E=1 adds the pinned interpreter and Python. Normal tests use no network.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-shell-'))
const real = process.env.OPENKUMI_SHELL_E2E === '1'
Object.assign(process.env, {
  OPENKUMI_HOME: home,
  OPENKUMI_MOCK: '1',
  OPENKUMI_VAULT_KEYS: path.join(home, 'keys'),
  OPENKUMI_TOOLS: real && process.env.OPENKUMI_TEST_TOOLS || path.join(home, 'tools'),
})
const db = await import('../src/db.ts')
const { createBot } = await import('../src/bots.ts')
const { HOME, workspaceDir } = await import('../src/config.ts')
const { kitProblem, kitDir } = await import('../src/video/kits.ts')
const { runBoxed } = await import('../src/video/run.ts')
const { setSuperpower, listSuperpowers, superpowerIndex } = await import('../src/superpowers.ts')
const { runTool, toolsFor, onACall } = await import('../src/tools.ts')
const ws = await import('../src/workspace.ts')
const { save } = await import('../src/secrets.ts')
const { zipText } = await import('../src/zip.ts')
const bot = await createBot({ name: 'Tester', provider: 'mock' })
const other = await createBot({ name: 'Other', provider: 'mock' })
const thread = db.createThread({ botId: bot.id, kind: 'chat' })
const otherThread = db.createThread({ botId: other.id, kind: 'chat' })
const list = async (t = thread) => (await toolsFor(t)).tools
const names = (tools) => tools.map((t) => t.name)
const file = (rel) => path.join(workspaceDir(bot.id), rel)
const unavailable = kitProblem('shell')
const skip = unavailable || (real ? false : 'set OPENKUMI_SHELL_E2E=1 to download Shell')
if (process.env.OPENKUMI_REQUIRE_BOX === '1') assert.equal(unavailable, null)
after(() => {
  db.closeDb()
  fs.rmSync(home, { recursive: true, force: true })
})

async function call(args, signal = new AbortController().signal, tools) {
  return runTool(tools ?? await list(), { name: 'run_command', arguments: JSON.stringify(args) }, { bot, thread, signal })
}

test('Shell adds a single tool only for the selected bot and cannot be called from a stale list', async () => {
  const power = listSuperpowers().find((p) => p.id === 'shell')
  assert.ok(power.icon && power.about && power.instructions && !power.signIn)
  for (const language of ['de', 'fr', 'es', 'pt']) assert.equal(power.translations[language].can.length, power.can.length)
  const before = names(await list())
  assert.ok(!before.includes('run_command'))
  if (unavailable) {
    await assert.rejects(setSuperpower(bot.id, 'shell', true), /cannot be used/)
    return
  }
  const cached = fs.existsSync(kitDir('shell'))
  await setSuperpower(bot.id, 'shell', true)
  const tools = await list()
  assert.deepEqual(names(tools), [...before, 'run_command'])
  assert.ok(!names(onACall(tools)).includes('run_command'))
  assert.ok(!names(await list(otherThread)).includes('run_command'))
  assert.match(superpowerIndex(bot.id, {}).join(' '), /Its tools: run_command/)
  await setSuperpower(bot.id, 'shell', false)
  assert.match(await call({ command: 'echo hello' }, undefined, tools), /Shell is not active/)
  assert.equal(fs.existsSync(kitDir('shell')), cached)
})

test('invalid input, links, oversize files and saved secrets are refused before downloading', { skip: unavailable ?? false }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  const cached = fs.existsSync(kitDir('shell'))
  const check = (args) => call({ command: 'true', ...args })
  for (const args of [{ command: ' ' }, { command: 'x'.repeat(32001) }, { timeout_seconds: 61 }, { timeout_seconds: 0 }, { timeout_seconds: '2' }, { inputs: 'files' }]) {
    assert.match(await check(args), /^Error:/)
  }
  ws.write(bot.id, 'files/docs/one', 'one')
  fs.symlinkSync(file('files/docs'), file('files/link'))
  fs.linkSync(file('files/docs/one'), file('files/hard'))
  for (const p of ['files/link/one', 'files/link', 'files/hard', '../private', 'files/../AGENTS.md', 'memory', '/etc', 'files/.git/config', 'files//docs', 'files/missing', null]) {
    assert.match(await check({ inputs: [p] }), /^Error:/, String(p))
  }
  const missing = await check({ inputs: ['files/missing/nested.txt'] })
  assert.match(missing, /^Error: .*files\/missing/)
  assert.ok(!missing.includes(home), 'input errors do not reveal host paths')
  fs.unlinkSync(file('files/hard'))
  fs.unlinkSync(file('files/link'))
  fs.writeFileSync(file('files/big'), '')
  fs.truncateSync(file('files/big'), 20_000_001)
  assert.match(await check({ inputs: ['files/big'] }), /20 MB/)
  fs.unlinkSync(file('files/big'))
  ws.write(bot.id, 'files/private', 'contains sample-token-123')
  save(bot.id, { name: 'test', sites: ['example.com'], value: 'sample-token-123', by: 'owner' })
  assert.match(await check({ inputs: ['files/private'] }), /saved secret/)
  assert.equal(fs.existsSync(kitDir('shell')), cached)
})

test('the OS also confines the interpreter, even outside the virtual filesystem', { skip: unavailable ?? false }, async () => {
  const scratch = fs.mkdtempSync(path.join(home, 'box-'))
  const listener = net.createServer((socket) => socket.end())
  await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve))
  try {
    const marker = path.join(home, 'marker')
    fs.writeFileSync(marker, 'intact')
    const script = `
      const fs = require('node:fs')
      const assert = require('node:assert/strict')
      assert.equal(process.env.OPENKUMI_HOME, undefined)
      assert.throws(() => fs.readFileSync(process.argv[1]))
      assert.throws(() => fs.writeFileSync(process.argv[1], 'changed'))
      assert.throws(() => fs.readFileSync('/etc/passwd'))
      assert.throws(() => require('node:child_process').execFileSync('/bin/sh', ['-c', 'echo hi']))
      fs.writeFileSync('inside', 'ok')
      const socket = require('node:net').connect(+process.argv[2], '127.0.0.1')
      socket.on('connect', () => process.exit(1))
      socket.on('error', () => console.log('blocked'))
    `
    const ran = await runBoxed(process.execPath, ['-e', script, marker, String(listener.address().port)], {
      box: { runtimeOnly: true, read: [], write: [scratch], run: [process.execPath], network: 'none', closed: [home] },
      cwd: scratch, env: { OPENSSL_CONF: '/dev/null' }, timeoutMs: 8000, signal: new AbortController().signal,
    })
    assert.equal(ran.code, 0, ran.stderr)
    assert.match(ran.stdout, /blocked/)
    assert.equal(fs.readFileSync(marker, 'utf8'), 'intact')
    assert.equal(fs.readFileSync(path.join(scratch, 'inside'), 'utf8'), 'ok')
  } finally {
    listener.close()
  }
})

test('pipelines, Python and SQLite work on disposable copies and return new binary and text files', { skip }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  ws.write(bot.id, 'files/unselected', 'leave this out')
  const bytes = Buffer.from([0, 1, 254, 255])
  ws.write(bot.id, 'files/batch/blob', bytes)
  ws.write(bot.id, 'files/batch/á b', 'b\na\nb\n')
  const result = await call({ inputs: ['files/batch/'], command: `set -e
sort 'files/batch/á b' | uniq > out/sorted.txt
echo '{"total":42}' | jq -r .total > out/total.txt
mkdir out/more
python3 - <<'PY'
import os, zipfile
assert not os.path.exists('files/unselected')
assert not os.path.exists('/etc/passwd')
assert 'OPENKUMI_HOME' not in os.environ
assert open('files/batch/blob','rb').read() == bytes([0, 1, 254, 255])
with zipfile.ZipFile('out/more/test.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write('out/sorted.txt', 'data.txt')
PY
rm -r files/batch
sqlite3 :memory: "select 3+4;"` })
  assert.match(result, /^Exit 0\.[\s\S]*stdout:\n7/, result)
  const folder = result.match(/files\/shell-[a-f0-9]+/)[0]
  assert.equal(fs.readFileSync(file(folder + '/total.txt'), 'utf8').trim(), '42')
  assert.equal(zipText(file(folder + '/more/test.zip'), 'data.txt'), 'a\nb\n')
  assert.deepEqual(fs.readFileSync(file('files/batch/blob')), bytes)
  assert.equal(fs.readFileSync(file('files/batch/á b'), 'utf8'), 'b\na\nb\n')
  assert.match(await call({ command: 'cat files/batch/blob' }), /^Error:/)
  assert.match(await call({ inputs: [folder + '/sorted.txt'], command: 'cat ' + folder + '/sorted.txt' }), /stdout:\na\nb/)
  assert.match(await call({ command: 'python3 -c "print(\'a\' * 20000)"' }), /output truncated/)
})

test('CSV tools can process 50,000 rows and pipe or redirect more than 1 MB', { skip }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  const csv = 'Berlin,3,2026-01-01,delivered\n'.repeat(50_000)
  ws.write(bot.id, 'files/bulk.csv', csv)
  const result = await call({ inputs: ['files/bulk.csv'], command: `set -e -o pipefail
cat files/bulk.csv | wc -l
sort files/bulk.csv > out/sorted.csv
awk -F, '{s+=$2} END {print s}' files/bulk.csv
cut -d, -f1 files/bulk.csv | sort | uniq -c` })
  assert.match(result, /^Exit 0\.[\s\S]*50000\s+150000\s+50000 Berlin/, result)
  assert.equal(fs.readFileSync(file(result.match(/files\/shell-\w+\/sorted.csv/)[0]), 'utf8'), csv)
})

test('Python can copy a full 8 MiB file and an oversized write cannot silently publish a partial file', { skip }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  const bytes = Buffer.alloc(8 * 1024 * 1024, 97)
  const input = 'files/boundary.bin'
  fs.writeFileSync(file(input), bytes)
  const result = await call({ inputs: [input], command: `python3 -c "open('out/copy', 'wb').write(open('files/boundary.bin', 'rb').read())"` })
  assert.match(result, /^Exit 0\./, result)
  assert.deepEqual(fs.readFileSync(file(result.match(/files\/shell-\w+\/copy/)[0])), bytes)
  const before = fs.readdirSync(file('files'))
  const appended = await call({ inputs: [input], command: 'cp files/boundary.bin out/big; echo x >> out/big' })
  assert.match(appended, /^Error: .*8 MiB/, appended)
  // With the interpreter defaults Python can ignore the failed flush at close and exit 0.
  const oversized = await call({ command: `echo ok > out/first; python3 -c "open('out/bad', 'wb').write(b'x' * 8388609)" 2>/dev/null`, timeout_seconds: 4 })
  assert.match(oversized, /^Error:/, oversized)
  assert.deepEqual(fs.readdirSync(file('files')), before)
  fs.appendFileSync(file(input), 'x')
  assert.match(await call({ inputs: [input], command: 'true' }), /8 MiB/)
})

test('the example from the bot instructions works and its result can be shown in chat', { skip }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  ws.write(bot.id, 'files/orders.csv', 'city,amount\nBerlin,5\nLondon,6\nBerlin,8\n')
  const command = fs.readFileSync('superpowers/shell/instructions.md', 'utf8').split('```sh\n')[1].split('```')[0]
  const result = await call({ command, inputs: ['files/orders.csv'] })
  assert.match(result, /3 orders/, result)
  const csv = result.match(/files\/shell-\w+\/cities.csv/)[0]
  assert.equal(fs.readFileSync(file(csv), 'utf8').replaceAll('\r', ''), 'city,orders\nBerlin,2\nLondon,1\n')
  const shown = await runTool(await list(), { name: 'show_files', arguments: JSON.stringify({ files: [csv] }) }, { bot, thread, signal: new AbortController().signal })
  assert.match(shown, /^Shown /)
})

test('failures, invalid outputs, timeouts, stopping and deactivation publish nothing', { skip }, async () => {
  await setSuperpower(bot.id, 'shell', true)
  save(bot.id, { name: 'test', sites: ['example.com'], value: 'sample-token-123', by: 'owner' }, { replace: true })
  const before = fs.readdirSync(file('files'))
  for (const [command, expected] of [
    ['echo fail >&2; exit 7', /Exit 7[\s\S]*fail/],
    ['ln -s good out/bad', /regular files/],
    ['mv out other; ln -s other out', /out\/ must be a directory/],
    ['echo secret > out/.hidden', /visible file/],
    ['echo sample-token-123 > out/private', /saved secret/],
    ['python3 -c "for i in range(500): open(\'out/\'+str(i), \'w\').close()"', /Too many output/],
    ['curl https://example.invalid', /^Error:/],
  ]) assert.match(await call({ command: 'echo ok > out/good; ' + command }), expected)
  const command = 'echo early > out/early; sleep 20'
  assert.match(await call({ command, timeout_seconds: 1 }), /stopped after 1 second/)
  const stop = new AbortController()
  const running = call({ command }, stop.signal)
  await wait(150)
  stop.abort()
  assert.match(await running, /stopped by the user/)
  const again = call({ command })
  await wait(150)
  await setSuperpower(bot.id, 'shell', false)
  assert.match(await again, /switched off/)
  assert.deepEqual(fs.readdirSync(file('files')), before)
  assert.deepEqual(fs.readdirSync(path.join(HOME, 'tmp')).filter((p) => p.startsWith('shell-')), [])
})
