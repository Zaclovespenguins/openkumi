import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

// Discovery runs commands in a private environment. Keep this test's own home and PATH empty so
// an OpenCode installed for the person running the tests is not found unless the test asks for it.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-opencode-'))
const testHome = path.join(tmp, 'home')
const testData = path.join(tmp, 'data')
const emptyBin = path.join(tmp, 'empty-bin')
const fakeDir = path.join(tmp, 'fake')
for (const dir of [testHome, testData, emptyBin, fakeDir]) fs.mkdirSync(dir, { recursive: true })
const realHome = process.env.HOME
const realPath = process.env.PATH
process.env.HOME = testHome
process.env.OPENKUMI_HOME = testData
process.env.PATH = emptyBin
delete process.env.OPENKUMI_OPENCODE_BIN

after(() => {
  if (realHome === undefined) delete process.env.HOME
  else process.env.HOME = realHome
  if (realPath === undefined) delete process.env.PATH
  else process.env.PATH = realPath
  fs.rmSync(tmp, { recursive: true, force: true })
})

const { parseVersion, versionAtLeast, parseAuthList, listedModels, modelName, classifyStatus, opencode } =
  await import('../src/providers/opencode.ts')
const { settings, updateSettings } = await import('../src/settings.ts')

const fakeBin = path.join(fakeDir, 'opencode')
const fakeConfig = path.join(fakeDir, 'fake.json')
const fakeLog = path.join(fakeDir, 'calls.jsonl')
fs.writeFileSync(
  fakeBin,
  `#!${process.execPath}
const fs = require('node:fs')
const path = require('node:path')
const dir = path.dirname(process.argv[1])
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'fake.json'), 'utf8'))
const args = process.argv.slice(2)
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
fs.appendFileSync(path.join(dir, 'calls.jsonl'), JSON.stringify({
  args,
  cwd: process.cwd(),
  env: {
    HOME: process.env.HOME,
    XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME,
    XDG_STATE_HOME: process.env.XDG_STATE_HOME,
    XDG_CACHE_HOME: process.env.XDG_CACHE_HOME,
    PROJECT_DISABLE: process.env.OPENCODE_CONFIG_PROJECT_DISABLE,
    AUTOUPDATE: process.env.OPENCODE_DISABLE_AUTOUPDATE,
    CONFIG_CONTENT: process.env.OPENCODE_CONFIG_CONTENT,
    SECRET: process.env.OPENKUMI_TEST_SECRET,
  },
}) + '\\n')
if (args.includes('--version')) {
  if (cfg.versionExit) process.exit(cfg.versionExit)
  process.stdout.write(cfg.version ?? 'opencode v2.6.6\\n')
  process.exit(0)
}
if (args.includes('auth')) {
  if (cfg.authExit) { process.stderr.write('auth failed\\n'); process.exit(cfg.authExit) }
  process.stdout.write(cfg.authRaw ?? JSON.stringify(cfg.auth ?? []) + '\\n')
  process.exit(0)
}
if (args.includes('models')) {
  if (cfg.modelsExit) { process.stderr.write('models failed\\n'); process.exit(cfg.modelsExit) }
  process.stdout.write(cfg.models ?? '')
  process.exit(0)
}
if (args[0] === 'acp') {
  require('node:readline').createInterface({ input: process.stdin }).on('line', line => {
    const { id, method, params } = JSON.parse(line)
    const results = {
      initialize: { protocolVersion: 1, agentCapabilities: { loadSession: true, sessionCapabilities: { resume: {} }, mcpCapabilities: { http: true } } },
      'session/new': { sessionId: cfg.session },
      'session/resume': { sessionId: params.sessionId },
      'session/prompt': { stopReason: 'end_turn' },
    }
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result: results[method] }) + '\\n')
  })
  return
}
process.stderr.write('unexpected arguments\\n')
process.exit(2)
`,
)
fs.chmodSync(fakeBin, 0o755)

function configure(cfg = {}) {
  fs.writeFileSync(fakeConfig, JSON.stringify({ version: 'opencode v2.6.6\n', auth: [], models: '', ...cfg }))
  fs.writeFileSync(fakeLog, '')
}
const calls = () => fs.readFileSync(fakeLog, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))

test('versions are parsed and compared as semver with prereleases below their release', () => {
  assert.deepEqual(parseVersion('opencode v2.6.6\n'), { text: '2.6.6', major: 2, minor: 6, patch: 6, pre: '' })
  assert.deepEqual(parseVersion('2.6.6-beta.1'), { text: '2.6.6-beta.1', major: 2, minor: 6, patch: 6, pre: 'beta.1' })
  assert.equal(parseVersion('opencode 2.6'), null)
  assert.equal(parseVersion('not a version'), null)
  const at = (text) => parseVersion(text)
  assert.equal(versionAtLeast(at('2.6.6'), at('2.6.6')), true)
  assert.equal(versionAtLeast(at('2.10.0'), at('2.6.6')), true)
  assert.equal(versionAtLeast(at('3.0.0'), at('2.6.6')), true)
  assert.equal(versionAtLeast(at('2.6.5'), at('2.6.6')), false)
  assert.equal(versionAtLeast(at('2.6.6-beta.1'), at('2.6.6')), false)
  assert.equal(versionAtLeast(at('2.6.6'), at('2.6.6-beta.1')), true)
})

test('auth list keeps model providers, drops MCP logins, and exposes only environment variable names', () => {
  const parsed = parseAuthList(
    JSON.stringify([
      { id: 'openai', name: 'OpenAI', connections: [{ type: 'oauth', access: 'sk-super-secret' }] },
      { id: 'opencode', name: 'OpenCode', connections: [{ type: 'api', key: 'sk-another-secret' }] },
      { id: 'mcp_context7', name: 'context7', connections: [{ type: 'oauth' }] },
      { id: 'anthropic', name: 'Anthropic', connections: [{ type: 'env', name: 'ANTHROPIC_API_KEY', value: 'sk-env-secret' }] },
      { id: 'strange', name: 'Strange', connections: [{ type: 'env', name: 'NOT A VARIABLE; rm -rf' }] },
    ]),
  )
  assert.deepEqual(parsed, {
    providers: [
      { id: 'openai', name: 'OpenAI', stored: true },
      { id: 'opencode', name: 'OpenCode', stored: true },
      { id: 'anthropic', name: 'Anthropic', stored: false },
      { id: 'strange', name: 'Strange', stored: false },
    ],
    envKeys: ['ANTHROPIC_API_KEY'],
  })
  assert.ok(!JSON.stringify(parsed).includes('sk-'))
  assert.deepEqual(parseAuthList('[]'), { providers: [], envKeys: [] })
  assert.equal(parseAuthList('No authenticated integrations'), null)
  assert.equal(parseAuthList('{}'), null)
})

test('models output is parsed as non-empty provider/model lines with a deterministic display name', () => {
  assert.equal(modelName('openai/gpt-6-luna-fast'), 'openai / gpt-6-luna-fast')
  assert.equal(modelName('openrouter/anthropic/claude'), 'openrouter / anthropic/claude')
  assert.equal(modelName('bare'), 'bare')
  assert.deepEqual(
    listedModels('\u001b[32mopenai/gpt-6-luna-fast\u001b[0m\n\nopencode/free-one\nopenai/gpt-6-luna-fast\nnot a model\nno-slash\n/openai\nopenai/\nopenrouter/anthropic/claude\n'),
    [
      { id: 'default', name: 'Default' },
      { id: 'openai/gpt-6-luna-fast', name: 'openai / gpt-6-luna-fast' },
      { id: 'opencode/free-one', name: 'opencode / free-one' },
      { id: 'openrouter/anthropic/claude', name: 'openrouter / anthropic/claude' },
    ],
  )
  assert.deepEqual(listedModels(''), [{ id: 'default', name: 'Default' }])
})

test('status classification distinguishes stored, environment-only, free and missing auth', () => {
  const stored = classifyStatus('/bin/opencode', '2.6.6', {
    providers: [{ id: 'openai', name: 'OpenAI', stored: true }, { id: 'anthropic', name: 'Anthropic', stored: false }],
    envKeys: ['ANTHROPIC_API_KEY'],
  }, 4)
  assert.equal(stored.connected, true)
  assert.equal(stored.detail, 'Signed in with OpenAI, Anthropic')
  assert.equal(stored.hint, '4 models available. Environment key: ANTHROPIC_API_KEY.')
  const env = classifyStatus('/bin/opencode', '2.6.6', {
    providers: [{ id: 'openai', name: 'OpenAI', stored: false }],
    envKeys: ['OPENAI_API_KEY'],
  }, 2)
  assert.equal(env.connected, true)
  assert.equal(env.detail, 'Using OPENAI_API_KEY environment key')
  const free = classifyStatus('/bin/opencode', '2.6.6', { providers: [], envKeys: [] }, 1)
  assert.equal(free.connected, true)
  assert.equal(free.detail, 'Free models available')
  const none = classifyStatus('/bin/opencode', '2.6.6', { providers: [], envKeys: [] }, 0)
  assert.equal(none.connected, false)
  assert.equal(none.detail, 'Installed, not signed in')
  assert.match(none.hint, /opencode auth login/)
  const noModels = classifyStatus('/bin/opencode', '2.6.6', {
    providers: [{ id: 'openai', name: 'OpenAI', stored: true }],
    envKeys: [],
  }, 0)
  assert.equal(noModels.connected, false)
  assert.equal(noModels.detail, 'No models available')
})

test('missing binary and a wrong configured path are reported with deterministic hints', async () => {
  const missing = path.join(tmp, 'not-here', 'opencode')
  updateSettings({ opencodePath: missing })
  assert.equal(settings().opencodePath, missing)
  process.env.OPENKUMI_TEST_SECRET = 'sk-config-secret'
  await opencode.refresh()
  const notFound = opencode.info()
  assert.equal(notFound.connected, false)
  assert.equal(notFound.detail, 'Not found')
  assert.match(notFound.hint, /not-here/)
  assert.ok(!JSON.stringify(notFound).includes('sk-config-secret'))
  assert.deepEqual(await opencode.models(), [{ id: 'default', name: 'Default' }])
  await assert.rejects(async () => {
    for await (const _ of opencode.turn({})) {
      // no events
    }
  }, /There is no OpenCode program/)
  delete process.env.OPENKUMI_TEST_SECRET

  updateSettings({ opencodePath: '' })
  const systemCopy = ['/usr/local/bin/opencode', '/opt/homebrew/bin/opencode'].find((file) => fs.existsSync(file))
  if (!systemCopy) {
    await opencode.refresh()
    const notInstalled = opencode.info()
    assert.equal(notInstalled.connected, false)
    assert.equal(notInstalled.detail, 'Not installed')
    assert.match(notInstalled.hint, /opencode auth login/)
  }
})

test('refresh uses standalone isolated commands and signed-in status excludes MCP logins and secrets', async () => {
  updateSettings({ opencodePath: fakeBin })
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  process.env.OPENCODE_CONFIG_CONTENT = '{"personal":true}'
  process.env.OPENKUMI_TEST_SECRET = 'sk-refresh-secret'
  configure({
    auth: [
      { id: 'openai', name: 'OpenAI', connections: [{ type: 'oauth', access: 'sk-auth-secret' }] },
      { id: 'opencode', name: 'OpenCode', connections: [{ type: 'api', key: 'sk-api-secret' }] },
      { id: 'mcp_context7', name: 'context7', connections: [{ type: 'oauth', token: 'sk-mcp-secret' }] },
    ],
    models: 'openai/gpt-6-luna-fast\nopencode/free-one\nopencode/free-two\nnoise\nopenai/gpt-6-luna-fast\n',
  })
  await opencode.refresh()
  const info = opencode.info()
  assert.equal(info.connected, true)
  assert.equal(info.path, fakeBin)
  assert.equal(info.version, '2.6.6')
  assert.equal(info.detail, 'Signed in with OpenAI, OpenCode')
  assert.equal(info.hint, '3 models available.')
  for (const secret of ['sk-refresh-secret', 'sk-auth-secret', 'sk-api-secret', 'sk-mcp-secret', 'context7']) {
    assert.ok(!JSON.stringify(info).includes(secret), `status must not contain ${secret}`)
  }

  const ran = calls()
  assert.deepEqual(ran.map((c) => c.args), [
    ['--standalone', '--version'],
    ['--standalone', 'auth', 'list', '--format', 'json'],
    ['--standalone', 'models'],
  ])
  const projectRoot = path.resolve(import.meta.dirname, '..', '..', '..')
  for (const call of ran) {
    assert.equal(call.env.PROJECT_DISABLE, '1')
    assert.equal(call.env.AUTOUPDATE, '1')
    assert.ok(!path.resolve(call.cwd).startsWith(projectRoot), `discovery ran inside the repository: ${call.cwd}`)
    assert.equal(call.env.CONFIG_CONTENT, undefined, 'personal OPENCODE_CONFIG_CONTENT leaked to discovery')
    assert.notEqual(call.env.HOME, realHome)
    assert.ok(call.env.XDG_CONFIG_HOME)
    assert.ok(call.env.XDG_STATE_HOME)
    assert.ok(call.env.XDG_CACHE_HOME)
  }

  // Models come from the cache after refresh; asking again does not start the CLI.
  const before = calls().length
  const listed = await opencode.models()
  assert.deepEqual(listed, [
    { id: 'default', name: 'Default' },
    { id: 'openai/gpt-6-luna-fast', name: 'openai / gpt-6-luna-fast' },
    { id: 'opencode/free-one', name: 'opencode / free-one' },
    { id: 'opencode/free-two', name: 'opencode / free-two' },
  ])
  assert.equal(await opencode.models(), listed)
  assert.equal(calls().length, before)
  await opencode.refresh()
  assert.equal(calls().length, before * 2)
  delete process.env.OPENKUMI_TEST_SECRET
  delete process.env.OPENCODE_CONFIG_CONTENT
})

test('an environment API key connects without claiming a stored login and never prints the key', async () => {
  process.env.OPENAI_API_KEY = 'sk-env-value-must-not-leak'
  configure({
    auth: [{ id: 'openai', name: 'OpenAI', connections: [{ type: 'env', name: 'OPENAI_API_KEY' }] }],
    models: 'openai/gpt-6-luna-fast\nopencode/free-one\n',
  })
  await opencode.refresh()
  const info = opencode.info()
  assert.equal(info.connected, true)
  assert.equal(info.detail, 'Using OPENAI_API_KEY environment key')
  assert.match(info.hint, /OPENAI_API_KEY/)
  assert.ok(!JSON.stringify(info).includes('sk-env-value-must-not-leak'))
  delete process.env.OPENAI_API_KEY
})

test('free models connect as signed out, and no auth with no models is reported clearly', async () => {
  configure({ auth: [], models: 'opencode/free-one\nopencode/free-two\n' })
  await opencode.refresh()
  const free = opencode.info()
  assert.equal(free.connected, true)
  assert.equal(free.detail, 'Free models available')
  assert.match(free.hint, /opencode auth login/)
  assert.ok(!/signed in/i.test(free.detail))

  configure({ auth: [], models: '' })
  await opencode.refresh()
  const none = opencode.info()
  assert.equal(none.connected, false)
  assert.equal(none.detail, 'Installed, not signed in')
  assert.match(none.hint, /opencode auth login/)

  configure({ auth: [{ id: 'openai', name: 'OpenAI', connections: [{ type: 'oauth' }] }], models: '' })
  await opencode.refresh()
  assert.equal(opencode.info().detail, 'No models available')
})

test('failed refresh and path changes clear the model cache, and unchecked binaries are refused', async () => {
  updateSettings({ opencodePath: fakeBin })
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  configure({ auth: [], models: 'opencode/free-one\n' })
  await opencode.refresh()
  assert.deepEqual((await opencode.models()).map((model) => model.id), ['default', 'opencode/free-one'])

  configure({ authExit: 1, modelsExit: 2 })
  await opencode.refresh()
  assert.equal(opencode.info().connected, false)
  assert.deepEqual(await opencode.models(), [{ id: 'default', name: 'Default' }])

  configure({ auth: [], models: 'opencode/free-one\n' })
  await opencode.refresh()
  assert.deepEqual((await opencode.models()).map((model) => model.id), ['default', 'opencode/free-one'])
  const other = path.join(fakeDir, 'opencode-other')
  fs.copyFileSync(fakeBin, other)
  fs.chmodSync(other, 0o755)
  process.env.OPENKUMI_OPENCODE_BIN = other
  configure({ auth: [], models: 'opencode/other-model\n' })
  await assert.rejects(async () => {
    for await (const _ of opencode.turn({})) {
      // no events
    }
  }, /has not been checked/)
  assert.deepEqual((await opencode.models()).map((model) => model.id), ['default', 'opencode/other-model'])

  process.env.OPENKUMI_OPENCODE_BIN = path.join(tmp, 'gone', 'opencode')
  assert.deepEqual(await opencode.models(), [{ id: 'default', name: 'Default' }])
  await assert.rejects(async () => {
    for await (const _ of opencode.turn({})) {
      // no events
    }
  }, /There is no OpenCode program/)
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
})

test('a shared OpenCode login cannot resume another bot’s conversation', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  configure({ models: 'opencode/free-one\n', session: 'ses_first' })
  await opencode.refresh()
  const run = async (bot, session = null) => {
    const cwd = path.join(tmp, bot, 'workspace')
    const req = { cwd, session, toolsUrl: '', instructions: '', input: 'hi', files: [], signal: new AbortController().signal }
    const events = []
    for await (const event of opencode.turn(req)) events.push(event)
    return events[0].id
  }
  const first = await run('first')
  assert.equal(await run('first', first), first)
  configure({ session: 'ses_second' })
  const second = await run('second')
  assert.equal(await run('second', second), second)
  const before = calls()
  await assert.rejects(run('second', first), /unavailable for this bot/)
  await assert.rejects(run('first', second), /unavailable for this bot/)
  await assert.rejects(run('first', '../../personal'), /unavailable for this bot/)
  assert.deepEqual(calls(), before)
})

test('old or unparseable versions and failing commands fail closed without asking for auth or models', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  configure({ version: 'opencode v2.6.5\n', auth: [{ id: 'openai', name: 'OpenAI', connections: [{ type: 'oauth' }] }] })
  await opencode.refresh()
  const old = opencode.info()
  assert.equal(old.connected, false)
  assert.equal(old.detail, 'Version too old')
  assert.match(old.hint, /2\.6\.6/)
  assert.equal(old.version, '2.6.5')
  assert.deepEqual(calls().map((c) => c.args), [['--standalone', '--version']])
  await assert.rejects(async () => {
    for await (const _ of opencode.turn({})) {
      // no events
    }
  }, /2\.6\.6 or later is required; found v2\.6\.5/)

  configure({ version: 'hello\n' })
  await opencode.refresh()
  assert.equal(opencode.info().connected, false)
  assert.equal(opencode.info().detail, 'Not answering')

  configure({ authExit: 1, models: 'opencode/free-one\n' })
  await opencode.refresh()
  assert.equal(opencode.info().connected, false)
  assert.equal(opencode.info().detail, 'Not answering')
  assert.match(opencode.info().hint, /exit code 1/)

  configure({ modelsExit: 2 })
  await opencode.refresh()
  assert.equal(opencode.info().connected, false)
  assert.equal(opencode.info().detail, 'Not answering')
  assert.match(opencode.info().hint, /exit code 2/)
})

test('a turn waits for discovery already in progress', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  updateSettings({ opencodePath: fakeBin })
  configure({ versionDelay: 300, models: 'opencode/free-one\n', session: 'ses_wait' })
  const refreshing = opencode.refresh()
  const workspace = path.join(tmp, 'waiting', 'workspace')
  const events = []
  for await (const event of opencode.turn({
    model: 'default', instructions: '', input: 'hi', files: [], session: null, cwd: workspace,
    toolsUrl: '', effort: '', webSearch: false, signal: new AbortController().signal,
  })) events.push(event)
  await refreshing
  assert.deepEqual(events, [{ type: 'session', id: 'ses_wait' }])
})

test('a stale refresh result cannot overwrite a check for a changed path', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  updateSettings({ opencodePath: fakeBin })
  configure({ versionDelay: 400, models: 'opencode/slow-model\n', session: 'ses_slow' })
  const slow = opencode.refresh()
  const deadline = Date.now() + 1000
  while (calls().length === 0 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 5))
  assert.ok(calls().length > 0, 'the slow discovery should have started')
  const other = path.join(fakeDir, 'opencode-other')
  fs.copyFileSync(fakeBin, other)
  fs.chmodSync(other, 0o755)
  process.env.OPENKUMI_OPENCODE_BIN = other
  configure({ models: 'opencode/fast-model\n', session: 'ses_fast' })
  await opencode.refresh()
  assert.equal(opencode.info().path, other)
  await slow
  assert.equal(opencode.info().path, other)
  assert.deepEqual((await opencode.models()).map((model) => model.id), ['default', 'opencode/fast-model'])
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
})

test('a failed spawn ends the turn promptly without waiting for exit timers', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  updateSettings({ opencodePath: fakeBin })
  configure({ models: 'opencode/free-one\n', session: 'ses_spawn' })
  await opencode.refresh()
  const original = fs.readFileSync(fakeBin, 'utf8')
  try {
    fs.writeFileSync(fakeBin, '#!/definitely/missing/opencode-interpreter\n')
    fs.chmodSync(fakeBin, 0o755)
    const workspace = path.join(tmp, 'spawn-fail', 'workspace')
    const began = Date.now()
    await assert.rejects(async () => {
      for await (const _ of opencode.turn({
        model: 'default', instructions: '', input: 'hi', files: [], session: null, cwd: workspace,
        toolsUrl: '', effort: '', webSearch: false, signal: new AbortController().signal,
      })) {
        // no events
      }
    }, /not installed on this computer/)
    assert.ok(Date.now() - began < 1500, 'a failed spawn should not wait through cleanup timers')
  } finally {
    fs.writeFileSync(fakeBin, original)
    fs.chmodSync(fakeBin, 0o755)
  }
})

test('aborting after a session opens but before prompting stops without the cancel wait', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
  updateSettings({ opencodePath: fakeBin })
  configure({
    models: 'opencode/free-one\n',
    session: 'ses_pre_prompt',
    configOptions: [
      { id: 'model', category: 'model', currentValue: 'mock/one', options: [{ value: 'mock/one' }, { value: 'mock/other' }] },
      { id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] },
    ],
    holdConfig: true,
  })
  await opencode.refresh()
  const controller = new AbortController()
  const workspace = path.join(tmp, 'abort-pre', 'workspace')
  const events = []
  const began = Date.now()
  let aborted = false
  for await (const event of opencode.turn({
    model: 'mock/other', instructions: '', input: 'hi', files: [], session: null, cwd: workspace,
    toolsUrl: '', effort: '', webSearch: false, signal: controller.signal,
  })) {
    events.push(event)
    if (!aborted) {
      aborted = true
      controller.abort()
    }
  }
  assert.equal(aborted, true)
  assert.ok(Date.now() - began < 1500, 'abort before prompting should not wait for the wind-down timeout')
  assert.ok(events.some((event) => event.type === 'session' && event.id === 'ses_pre_prompt'))
})
