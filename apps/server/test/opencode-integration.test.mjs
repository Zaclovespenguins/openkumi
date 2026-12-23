import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { pathToFileURL } from 'node:url'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kumi-opencode-integration-'))
const sharedFixture = path.resolve(import.meta.dirname, 'fixtures', 'fake-opencode.mjs')
after(() => fs.rmSync(root, { recursive: true, force: true }))

function run(file, args, { env = {}, cwd = process.cwd() } = {}) {
  return new Promise((resolve, reject) => {
    const nodeScript = process.platform === 'win32' && /\.(mjs|js)$/i.test(file) && file !== process.execPath
    const executable = nodeScript ? process.execPath : file
    const argv = nodeScript ? [file, ...args] : args
    const child = spawn(executable, argv, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', reject)
    child.on('close', (code, signal) => resolve({ code, signal, stdout, stderr }))
  })
}

const readLines = (file) =>
  fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

/** A copy of the shared fixture with a sidecar config, so it works without inherited variables. */
function copyFixture(name, config = {}) {
  const dir = fs.mkdtempSync(path.join(root, name + '-'))
  const script = path.join(dir, 'fake-opencode.mjs')
  fs.copyFileSync(sharedFixture, script)
  let program = script
  if (process.platform === 'win32') {
    program = path.join(dir, 'fake-opencode.cmd')
    fs.writeFileSync(program, `@"${process.execPath}" "${script}" %*\r\n`)
  } else {
    fs.chmodSync(program, 0o755)
  }
  const log = path.join(dir, 'requests.jsonl')
  fs.writeFileSync(path.join(dir, 'fake-opencode.json'), JSON.stringify({ log, ...config }))
  return { dir, program, log }
}

test('shared fixture defaults report v2.6.6 signed in, honor sidecar config, and log CLI requests', async () => {
  const dir = fs.mkdtempSync(path.join(root, 'cli-'))
  const log = path.join(dir, 'requests.jsonl')
  const env = { FAKE_OPENCODE_LOG: log }

  const version = await run(sharedFixture, ['--version'], { env })
  assert.deepEqual([version.code, version.stdout.trim(), version.stderr], [0, 'opencode v2.6.6', ''])

  const auth = await run(sharedFixture, ['--standalone', 'auth', 'list', '--format', 'json'], { env })
  assert.equal(auth.code, 0)
  assert.deepEqual(JSON.parse(auth.stdout), [{ id: 'opencode', name: 'OpenCode', connections: [{ type: 'oauth' }] }])

  const models = await run(sharedFixture, ['--standalone', 'models'], { env })
  assert.equal(models.code, 0)
  assert.deepEqual(models.stdout.trim().split('\n'), ['demo/sample', 'demo/other'])

  const logged = readLines(log).filter((entry) => entry.event === 'cli')
  assert.deepEqual(
    logged.map((entry) => entry.args),
    [['--version'], ['--standalone', 'auth', 'list', '--format', 'json'], ['--standalone', 'models']],
  )
  for (const entry of logged) {
    assert.equal(entry.cwd, process.cwd())
    assert.equal(typeof entry.pid, 'number')
  }

  const signedOut = copyFixture('signed-out', { auth: [] })
  const empty = await run(signedOut.program, ['--standalone', 'auth', 'list', '--format', 'json'])
  assert.equal(empty.stdout.trim(), '[]')

  const old = copyFixture('old', { version: '2.6.5' })
  const oldVersion = await run(old.program, ['--version'])
  assert.equal(oldVersion.stdout.trim(), 'opencode v2.6.5')

  const failed = copyFixture('failed', { modelsExit: 4, modelsError: 'models unavailable' })
  const failure = await run(failed.program, ['--standalone', 'models'])
  assert.equal(failure.code, 4)
  assert.match(failure.stderr, /models unavailable/)
  assert.deepEqual(readLines(failed.log).map((entry) => entry.args), [['--standalone', 'models']])
})

test('provider discovery and real spawned turns use the fixture default pong, resume, and cleanup', async () => {
  const fake = copyFixture('provider')
  const dir = fake.dir
  const log = fake.log
  const output = path.join(dir, 'result.json')
  const workspace = path.join(dir, 'bot', 'workspace')
  const kumiHome = path.join(dir, 'kumi-home')
  const sharedData = path.join(dir, 'shared-data')
  fs.mkdirSync(workspace, { recursive: true })
  fs.mkdirSync(kumiHome, { recursive: true })
  fs.mkdirSync(sharedData, { recursive: true, mode: 0o700 })

  const providerUrl = pathToFileURL(path.resolve(import.meta.dirname, '..', 'src', 'providers', 'opencode.ts')).href
  const script = path.join(dir, 'run.mjs')
  fs.writeFileSync(
    script,
    `import fs from 'node:fs'
const { opencode } = await import(${JSON.stringify(providerUrl)})
const workspace = ${JSON.stringify(workspace)}
const request = (extra) => ({
  model: 'default', instructions: '', input: 'hello', files: [], session: null, cwd: workspace,
  toolsUrl: '', effort: '', webSearch: false, signal: new AbortController().signal, ...extra,
})
const collect = async (req) => {
  const events = []
  for await (const event of opencode.turn(req)) events.push(event)
  return events
}
await opencode.refresh()
const info = opencode.info()
const models = (await opencode.models()).map((model) => model.id)
const first = await collect(request({ instructions: 'SYS1', input: 'first' }))
const session = first.find((event) => event.type === 'session')?.id
const second = await collect(request({ instructions: 'SYS2', input: 'second', session, model: 'demo/other', effort: 'high' }))
fs.writeFileSync(${JSON.stringify(output)}, JSON.stringify({ info, models, first, second }))
`,
  )

  const helper = await run(process.execPath, [script], {
    cwd: path.resolve(import.meta.dirname, '..'),
    env: {
      OPENKUMI_HOME: kumiHome,
      OPENKUMI_OPENCODE_BIN: fake.program,
      OPENKUMI_MOCK: '',
      XDG_DATA_HOME: sharedData,
    },
  })
  assert.equal(helper.code, 0, helper.stderr)
  assert.equal(fs.existsSync(output), true, 'helper did not finish its turns')

  const result = JSON.parse(fs.readFileSync(output, 'utf8'))
  assert.equal(result.info.connected, true)
  assert.equal(result.info.version, '2.6.6')
  assert.equal(result.info.detail, 'Signed in with OpenCode')
  assert.equal(result.info.hint, '2 models available.')
  assert.deepEqual(result.models, ['default', 'demo/sample', 'demo/other'])

  const session = result.first.find((event) => event.type === 'session')?.id
  assert.equal(typeof session, 'string')
  assert.deepEqual(result.first, [
    { type: 'session', id: session },
    { type: 'text_delta', delta: 'pong' },
    { type: 'item', item: { type: 'message', role: 'assistant', text: 'pong' } },
    { type: 'usage', model: 'demo/sample', input: 12, cached: 0, output: 1 },
  ])
  assert.deepEqual(result.second, [
    { type: 'session', id: session },
    { type: 'text_delta', delta: 'pong' },
    { type: 'item', item: { type: 'message', role: 'assistant', text: 'pong' } },
    { type: 'usage', model: '', input: 12, cached: 0, output: 1 },
  ])

  const note = fs.readFileSync(log, 'utf8') // Sidecar logging works despite the sanitized child environment.
  assert.ok(note.length > 0)
  const entries = readLines(log)
  const requests = (method) => entries.filter((entry) => entry.event === 'request' && entry.method === method)

  assert.deepEqual(
    entries.filter((entry) => entry.event === 'cli').map((entry) => entry.args),
    [
      ['--standalone', '--version'],
      ['--standalone', 'auth', 'list', '--format', 'json'],
      ['--standalone', 'models'],
      ['acp'],
      ['acp'],
    ],
  )
  const privateCwd = path.resolve(workspace, '..', 'private', 'opencode')
  assert.equal(requests('session/new').length, 1)
  assert.equal(requests('session/resume').length, 1)
  assert.deepEqual(requests('session/resume')[0].params, { sessionId: session, cwd: privateCwd, mcpServers: [] })
  assert.deepEqual(
    requests('session/set_config_option').map((entry) => entry.params),
    [
      { sessionId: session, configId: 'model', value: 'demo/other' },
      { sessionId: session, configId: 'effort', value: 'high' },
    ],
  )
  assert.deepEqual(
    requests('session/prompt').map((entry) => entry.params.prompt),
    [
      [
        { type: 'text', text: 'SYS1', annotations: { audience: ['assistant'] } },
        { type: 'text', text: 'first' },
      ],
      [
        { type: 'text', text: 'SYS2', annotations: { audience: ['assistant'] } },
        { type: 'text', text: 'second' },
      ],
    ],
  )
  const markers = fs.readdirSync(privateCwd).filter((name) => name.startsWith('.session-'))
  assert.equal(markers.length, 1)

  const started = entries.filter((entry) => entry.event === 'started')
  assert.equal(started.length, 2)
  for (const pid of new Set(entries.map((entry) => entry.pid).filter((pid) => typeof pid === 'number'))) {
    assert.equal(alive(pid), false, `fixture process ${pid} should be gone`)
  }
})
