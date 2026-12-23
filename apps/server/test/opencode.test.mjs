import { opencodeBin } from './fixtures/opencode-bin.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, afterEach, test } from 'node:test'

// Discovery runs commands in a private environment. Keep this test's own home and PATH empty so
// an OpenCode installed for the person running the tests is not found unless the test asks for it.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-opencode-'))
const testHome = path.join(tmp, 'home')
const testData = path.join(tmp, 'data')
const emptyBin = path.join(tmp, 'empty-bin')
const fakeDir = path.join(tmp, 'fake')
for (const dir of [testHome, testData, emptyBin, fakeDir]) fs.mkdirSync(dir, { recursive: true })
const original = { ...process.env }
process.env.HOME = testHome
process.env.OPENKUMI_HOME = testData
process.env.PATH = emptyBin
delete process.env.OPENKUMI_OPENCODE_BIN
const isolated = { ...process.env }
function restore(env) {
  for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key]
  Object.assign(process.env, env)
}
afterEach(() => {
  restore(isolated)
  if (settings().opencodePath) updateSettings({ opencodePath: '' })
})
after(() => {
  restore(original)
  fs.rmSync(tmp, { recursive: true, force: true })
})

const { parseVersion, versionAtLeast, parseAuthList, listedModels, modelName, classifyStatus, opencode } =
  await import('../src/providers/opencode.ts')
const { settings, updateSettings } = await import('../src/settings.ts')

const fakeBin = opencodeBin(fakeDir)
const fakeLog = path.join(fakeDir, 'calls.jsonl')
// Only the fixture's interpreter is available on this test's PATH.
if (process.platform !== 'win32') fs.symlinkSync(process.execPath, path.join(emptyBin, 'node'))

function configure({ session, ...cfg } = {}) {
  fs.writeFileSync(path.join(fakeDir, 'fake-opencode.json'), JSON.stringify({
    auth: [], models: '', log: fakeLog, ...cfg, acp: { sessionId: session, reply: null, usage: null },
  }))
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

test('mixed credentials distinguish stored logins from environment keys', () => {
  const stored = classifyStatus('/bin/opencode', '2.6.6', {
    providers: [{ id: 'openai', name: 'OpenAI', stored: true }, { id: 'anthropic', name: 'Anthropic', stored: false }],
    envKeys: ['ANTHROPIC_API_KEY'],
  }, 4)
  assert.equal(stored.connected, true)
  assert.equal(stored.detail, 'Signed in with OpenAI, Anthropic')
  assert.equal(stored.hint, '4 models available. Environment key: ANTHROPIC_API_KEY.')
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
    assert.notEqual(call.env.HOME, original.HOME)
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
})

test('an environment API key connects without claiming a stored login and never prints the key', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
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
})

test('free models connect as signed out, and no auth with no models is reported clearly', async () => {
  process.env.OPENKUMI_OPENCODE_BIN = fakeBin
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
  const other = opencodeBin(fakeDir, 'other')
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

test('discovery rejects unsupported versions and failed auth or model commands', async () => {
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
  configure({ models: 'opencode/free-one\n', session: 'ses_wait' })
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
  const release = path.join(tmp, 'release')
  configure({ waitFor: release, models: 'opencode/slow-model\n' })
  const slow = opencode.refresh()
  const other = opencodeBin(tmp, 'fast')
  try {
    const deadline = Date.now() + 5000
    while (!calls().length && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 10))
    assert.ok(calls().length, 'first version check started')
    fs.writeFileSync(path.join(tmp, 'fake-opencode.json'), JSON.stringify({ models: 'opencode/fast-model' }))
    process.env.OPENKUMI_OPENCODE_BIN = other
    await opencode.refresh()
    assert.equal(opencode.info().path, other)
  } finally {
    fs.writeFileSync(release, '')
    await slow
  }
  assert.equal(opencode.info().path, other)
  assert.deepEqual((await opencode.models()).map((model) => model.id), ['default', 'opencode/fast-model'])
})

test('a failed spawn ends the turn promptly without waiting for exit timers', { skip: process.platform === 'win32' }, async () => {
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
