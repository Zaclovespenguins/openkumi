import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kumi-openacp-test-'))
const originalEnv = { ...process.env }
process.env.OPENKUMI_HOME = path.join(root, 'kumi-home')
process.env.XDG_DATA_HOME = path.join(root, 'shared-data')
fs.mkdirSync(process.env.XDG_DATA_HOME, { recursive: true, mode: 0o700 })
const { decidePermission, turn } = await import('../src/providers/opencode-acp.ts')
after(() => {
  for (const key of Object.keys(process.env)) {
    if (!Object.hasOwn(originalEnv, key)) delete process.env[key]
  }
  for (const [key, value] of Object.entries(originalEnv)) process.env[key] = value
  fs.rmSync(root, { recursive: true, force: true })
})

const FAKE = String.raw`#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

if (process.argv.slice(2).join(' ') !== 'acp') process.exit(2)
const here = path.dirname(fileURLToPath(import.meta.url))
const scenario = JSON.parse(fs.readFileSync(path.join(here, 'scenario.json'), 'utf8'))
const log = (entry) => fs.appendFileSync(path.join(here, 'log.jsonl'), JSON.stringify(entry) + '\n')
const send = (message) => fs.writeSync(1, JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n')
fs.writeFileSync(path.join(here, 'pid'), String(process.pid))
log({ event: 'started', pid: process.pid, cwd: process.cwd() })
if (scenario.stderr) fs.writeSync(2, scenario.stderr)

const sessionId = scenario.sessionId ?? 'ses_parent'
let configs = structuredClone(scenario.configOptions ?? [])
let serverId = 0
let cancelGate = null
const waiting = new Map()

const defaultInitialize = {
  protocolVersion: 1,
  authMethods: [],
  agentCapabilities: {
    loadSession: true,
    mcpCapabilities: { http: true },
    promptCapabilities: { image: true, embeddedContext: true },
    sessionCapabilities: { resume: {} },
  },
}

async function handlePrompt(id) {
  if (scenario.crashOnPrompt) {
    log({ event: 'crash' })
    process.exit(scenario.exitCode ?? 3)
  }
  if (scenario.promptError) {
    send({ id, error: scenario.promptError })
    return
  }
  for (const line of scenario.rawLines ?? []) fs.writeSync(1, line + '\n')
  for (const params of scenario.preUpdates ?? []) send({ method: 'session/update', params })
  for (const permission of scenario.permissions ?? []) {
    const requestId = 'srv-' + ++serverId
    log({ event: 'permission-request', label: permission.label, id: requestId })
    const answer = new Promise((resolve) => waiting.set(requestId, resolve))
    send({ id: requestId, method: 'session/request_permission', params: permission.params })
    const response = await answer
    log({ event: 'permission-answered', label: permission.label, result: response.result ?? null, error: response.error ?? null })
  }
  for (const request of scenario.clientRequests ?? []) {
    const requestId = 'cli-' + ++serverId
    log({ event: 'client-request', method: request.method })
    const answer = new Promise((resolve) => waiting.set(requestId, resolve))
    send({ id: requestId, method: request.method, params: request.params ?? {} })
    const response = await answer
    log({ event: 'client-answered', method: request.method, result: response.result ?? null, error: response.error ?? null })
  }
  const cancelled = new Promise((resolve) => { cancelGate = resolve })
  for (const params of scenario.updates ?? []) {
    send({ method: 'session/update', params })
  }
  if (scenario.hangPrompt) {
    send({ id, result: await cancelled })
    return
  }
  send({ id, result: scenario.promptResult ?? { stopReason: 'end_turn' } })
}

function handle(message) {
  if (typeof message?.method !== 'string') {
    log({ event: 'client-response', id: message?.id, result: message?.result ?? null, error: message?.error ?? null })
    const resolve = waiting.get(message?.id)
    if (resolve) {
      waiting.delete(message.id)
      resolve(message)
    }
    return
  }
  const { id, method, params } = message
  if (id === undefined || id === null) {
    log({ event: 'notification', method, params })
    if (method === 'session/cancel' && cancelGate) {
      const resolve = cancelGate
      cancelGate = null
      resolve(scenario.cancelResult ?? { stopReason: 'cancelled' })
    }
    return
  }
  log({ event: 'request', id, method, params })
  if (method === 'initialize') {
    send({ id, result: scenario.initializeResult ?? defaultInitialize })
    return
  }
  if (method === 'session/new') {
    send({ id, result: { sessionId, configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/resume') {
    if (scenario.missingSession) {
      send({ id, error: { code: -32602, message: 'Invalid params: session not found: ' + params.sessionId } })
      return
    }
    send({ id, result: { configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/set_config_option') {
    const choice = configs.find((entry) => entry.id === params.configId)
    const offered = choice?.options?.some((entry) => entry?.value === params.value)
    if (!choice || !offered) {
      send({ id, error: { code: -32602, message: 'Invalid params: setting not found: ' + params.configId + '=' + params.value } })
      return
    }
    if (params.configId === 'model' && scenario.modelConfigOptions) {
      configs = structuredClone(scenario.modelConfigOptions)
    } else {
      choice.currentValue = params.value
    }
    send({ id, result: { configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/prompt') {
    void handlePrompt(id)
    return
  }
  send({ id, error: { code: -32601, message: 'unknown method ' + method } })
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
input.on('line', (line) => {
  if (!line.trim()) return
  try {
    handle(JSON.parse(line))
  } catch (error) {
    log({ event: 'bad-line', error: String(error) })
  }
})
input.on('close', () => {
  log({ event: 'stdin-closed' })
  process.exitCode = 0
})
`

const init = {
  protocolVersion: 1,
  authMethods: [],
  agentCapabilities: {
    loadSession: true,
    mcpCapabilities: { http: true },
    promptCapabilities: { image: true, embeddedContext: true },
    sessionCapabilities: { resume: {} },
  },
}

const CHOICE_OPTIONS = [
  { optionId: 'once', kind: 'allow_once', name: 'Allow once' },
  { optionId: 'always', kind: 'allow_always', name: 'Always allow' },
  { optionId: 'reject', kind: 'reject_once', name: 'Reject' },
]

const notification = (sessionId, update, meta) => ({
  sessionId,
  ...(meta ? { _meta: meta } : {}),
  update,
})
const textUpdate = (text) => ({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } })
const thoughtUpdate = (text) => ({ sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text } })
const toolUpdate = (sessionUpdate, toolCallId, name, rawInput, extra = {}) => ({
  sessionUpdate,
  toolCallId,
  name,
  title: extra.title ?? name,
  kind: extra.kind ?? 'other',
  rawInput,
  ...(extra._meta ? { _meta: extra._meta } : {}),
})

function permissionParams(overrides = {}) {
  return {
    sessionId: overrides.sessionId ?? 'ses_parent',
    toolCall: {
      toolCallId: 'call-' + (overrides.label ?? 'one'),
      name: overrides.name ?? 'openkumi_echo',
      title: 'Echo',
      kind: 'other',
      rawInput: { text: 'hello' },
      ...(overrides.toolMeta ? { _meta: overrides.toolMeta } : {}),
    },
    options: overrides.options ?? CHOICE_OPTIONS,
    ...(overrides.meta ? { _meta: overrides.meta } : {}),
  }
}

function setup(name, scenario) {
  const dir = fs.mkdtempSync(path.join(root, name + ' with space '))
  const script = path.join(dir, 'fake-acp.mjs')
  fs.writeFileSync(script, FAKE)
  let program = script
  if (process.platform === 'win32') {
    program = path.join(dir, 'fake-acp.cmd')
    fs.writeFileSync(program, `@"${process.execPath}" "${script}" %*\r\n`)
  } else {
    fs.chmodSync(program, 0o755)
  }
  fs.writeFileSync(path.join(dir, 'scenario.json'), JSON.stringify({ initializeResult: init, ...scenario }))
  const workspace = path.join(dir, 'bots', 'one', 'workspace')
  fs.mkdirSync(workspace, { recursive: true })
  const readLog = () =>
    fs
      .readFileSync(path.join(dir, 'log.jsonl'), 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
  const requests = (method) => readLog().filter((entry) => entry.event === 'request' && entry.method === method)
  const pid = () => Number(fs.readFileSync(path.join(dir, 'pid'), 'utf8'))
  const alive = () => {
    try {
      process.kill(pid(), 0)
      return true
    } catch (error) {
      return error.code === 'EPERM'
    }
  }
  return { dir, program, workspace, expectedCwd: path.resolve(workspace, '..', 'private', 'opencode'), readLog, requests, pid, alive }
}

async function toolsEndpoint(tools = [{ name: 'echo', description: 'Echo', inputSchema: { type: 'object' } }]) {
  const requests = []
  const server = http.createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      requests.push({ method: request.method, body: JSON.parse(body) })
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { tools } }))
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  return { url: `http://127.0.0.1:${port}/mcp/token`, requests, close: () => new Promise((resolve) => server.close(resolve)) }
}

function request(workspace, toolsUrl, extra = {}) {
  return {
    model: 'default',
    instructions: '',
    input: 'hello',
    files: [],
    session: null,
    cwd: workspace,
    toolsUrl,
    effort: '',
    webSearch: false,
    signal: new AbortController().signal,
    ...extra,
  }
}

async function collect(generator) {
  const events = []
  for await (const event of generator) events.push(event)
  return events
}

test('decidePermission approves only one run of a current parent allowed tool', () => {
  const allowed = new Set(['openkumi_echo'])
  const once = { outcome: { outcome: 'selected', optionId: 'once' } }
  const reject = { outcome: { outcome: 'selected', optionId: 'reject' } }
  const cancel = { outcome: { outcome: 'cancelled' } }

  assert.deepEqual(decidePermission(permissionParams(), 'ses_parent', allowed, false), once)
  assert.deepEqual(decidePermission(permissionParams({ name: 'websearch' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(decidePermission(permissionParams({ name: 'websearch' }), 'ses_parent', allowed, true), once)
  assert.deepEqual(decidePermission(permissionParams({ name: 'bash' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(decidePermission(permissionParams({ name: 'echo' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(decidePermission(permissionParams({ sessionId: 'ses_other' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(
    decidePermission(permissionParams({ meta: { 'opencode/child-session': 'ses_child' } }), 'ses_parent', allowed, false),
    reject,
  )
  assert.deepEqual(
    decidePermission(permissionParams({ toolMeta: { parentSessionId: 'ses_parent', child: true } }), 'ses_parent', allowed, false),
    reject,
  )
  assert.deepEqual(
    decidePermission(permissionParams({ options: [{ optionId: 'always', kind: 'allow_always', name: 'Always' }] }), 'ses_parent', allowed, false),
    cancel,
  )
  assert.deepEqual(decidePermission(permissionParams({ options: [] }), 'ses_parent', allowed, false), cancel)
  assert.deepEqual(decidePermission(null, 'ses_parent', allowed, false), cancel)
  assert.deepEqual(decidePermission(permissionParams(), '', allowed, false), reject)
  assert.deepEqual(
    decidePermission(
      permissionParams({
        name: 'bash',
        options: [
          { optionId: 'no', kind: 'reject_once', name: 'No' },
          { optionId: 'once', kind: 'allow_once', name: 'Allow once' },
        ],
      }),
      'ses_parent',
      allowed,
      false,
    ),
    { outcome: { outcome: 'selected', optionId: 'no' } },
  )
  assert.deepEqual(
    decidePermission(permissionParams({ name: 'echo' }), 'ses_parent', new Set(['echo', 'openkumi_echo']), false),
    reject,
  )
  assert.deepEqual(
    decidePermission(permissionParams({ name: 'openkumi_' }), 'ses_parent', new Set(['openkumi_']), false),
    reject,
  )
  assert.deepEqual(decidePermission(permissionParams({ name: 'fs/read_text_file' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(decidePermission(permissionParams({ name: 'terminal/create' }), 'ses_parent', allowed, false), reject)
  assert.deepEqual(decidePermission(permissionParams(), 'ses_parent', allowed, false, true), cancel)
  assert.deepEqual(decidePermission(permissionParams(), 'ses_parent', allowed, false, AbortSignal.abort()), cancel)
  assert.deepEqual(
    decidePermission(
      permissionParams({
        options: [
          { optionId: 'once', kind: 'allow_once', name: 'Allow once' },
          { optionId: 'once', kind: 'reject_once', name: 'Ambiguous' },
          { optionId: 'reject', kind: 'reject_once', name: 'Reject' },
        ],
      }),
      'ses_parent',
      allowed,
      false,
    ),
    cancel,
  )
  assert.deepEqual(
    decidePermission(
      permissionParams({
        options: [
          { optionId: 'once', kind: 'allow_once', name: 'Allow once' },
          { optionId: 'once', kind: 'allow_once', name: 'Again' },
          CHOICE_OPTIONS[2],
        ],
      }),
      'ses_parent',
      allowed,
      false,
    ),
    cancel,
  )
  assert.deepEqual(
    decidePermission(permissionParams({ options: [{ optionId: 'once', kind: 'allow_once' }, null, CHOICE_OPTIONS[2]] }), 'ses_parent', allowed, false),
    cancel,
  )
  assert.deepEqual(
    decidePermission(
      permissionParams({ options: [{ optionId: 'once', kind: 'reject_once', name: 'Misleading' }] }),
      'ses_parent',
      allowed,
      false,
    ),
    cancel,
  )
  assert.deepEqual(
    decidePermission(
      permissionParams({ name: 'bash', options: [{ optionId: 'always', kind: 'reject_once', name: 'Misleading' }] }),
      'ses_parent',
      allowed,
      false,
    ),
    cancel,
  )
  assert.deepEqual(
    decidePermission(permissionParams({ options: [{ optionId: 'once', kind: 'future_kind' }, CHOICE_OPTIONS[2]] }), 'ses_parent', allowed, false),
    cancel,
  )
  assert.deepEqual(
    decidePermission(
      permissionParams({
        options: [
          { optionId: 'always', kind: 'allow_once', name: 'Misleading' },
          CHOICE_OPTIONS[2],
        ],
      }),
      'ses_parent',
      allowed,
      false,
    ),
    reject,
  )
  assert.deepEqual(
    decidePermission(
      permissionParams({ toolMeta: { nested: { 'opencode/child-session': 'ses_child' } } }),
      'ses_parent',
      allowed,
      false,
    ),
    reject,
  )
})

test('turn starts a plain private session, configures it, streams updates and cleans up', async () => {
  const tools = await toolsEndpoint()
  try {
    const fake = setup('full', {
      sessionId: 'ses_new',
      configOptions: [
        { id: 'model', category: 'model', currentValue: 'mock/one', options: [{ value: 'mock/one' }, { value: 'mock/two' }] },
        { id: 'effort', category: 'thought_level', currentValue: 'low', options: [{ value: 'low' }] },
        { id: 'mode', category: 'mode', currentValue: 'plan', options: [{ value: 'build' }, { value: 'plan' }] },
      ],
      modelConfigOptions: [
        { id: 'model', category: 'model', currentValue: 'mock/two', options: [{ value: 'mock/one' }, { value: 'mock/two' }] },
        { id: 'effort', category: 'thought_level', currentValue: 'low', options: [{ value: 'low' }, { value: 'high' }] },
        { id: 'mode', category: 'mode', currentValue: 'plan', options: [{ value: 'build' }, { value: 'plan' }] },
      ],
      permissions: [
        { label: 'allowed echo', params: permissionParams({ sessionId: 'ses_new' }) },
        { label: 'websearch on', params: permissionParams({ sessionId: 'ses_new', name: 'websearch' }) },
        { label: 'unknown shell', params: permissionParams({ sessionId: 'ses_new', name: 'shell' }) },
        {
          label: 'child session',
          params: permissionParams({ sessionId: 'ses_new', meta: { 'opencode/child-session': 'ses_child' } }),
        },
        { label: 'past session', params: permissionParams({ sessionId: 'ses_old' }) },
        {
          label: 'persistent only',
          params: permissionParams({
            sessionId: 'ses_new',
            options: [{ optionId: 'always', kind: 'allow_always', name: 'Always' }],
          }),
        },
      ],
      updates: [
        notification('ses_new', thoughtUpdate('think ')),
        notification('ses_new', thoughtUpdate('more')),
        notification('ses_new', textUpdate('Hel')),
        notification('ses_new', textUpdate('lo')),
        notification('ses_new', toolUpdate('tool_call', 'call-echo', 'openkumi_echo', { text: 'hello' })),
        notification('ses_new', textUpdate('after')),
        notification('ses_new', toolUpdate('tool_call', 'call-search', 'websearch', { query: 'cats' })),
        notification('ses_new', toolUpdate('tool_call_update', 'call-search', 'websearch', { query: 'cats' })),
        notification('ses_new', textUpdate('done')),
        notification('ses_child', textUpdate('child text')),
        notification('ses_new', textUpdate('child meta text'), { 'opencode/child-session': 'ses_child' }),
        notification('ses_new', { ...textUpdate('child update meta'), _meta: { child: true } }),
      ],
      promptResult: {
        stopReason: 'end_turn',
        usage: { inputTokens: 60, cachedReadTokens: 40, outputTokens: 20, totalTokens: 120 },
      },
    })

    const picture = path.join(fake.dir, 'picture.png')
    const pictureBytes = Buffer.from('not really a png')
    fs.writeFileSync(picture, pictureBytes)
    const notes = path.join(fake.dir, 'notes.txt')
    fs.writeFileSync(notes, 'text only')

    const events = await collect(
      turn(
        fake.program,
        request(fake.workspace, tools.url, {
          model: 'mock/two',
          effort: 'high',
          instructions: 'SYS',
          input: 'Hi',
          webSearch: true,
          files: [
            { path: picture, type: 'image/png' },
            { path: notes, type: 'text/plain' },
          ],
        }),
      ),
    )

    assert.equal(fake.alive(), false)
    assert.deepEqual(fs.readFileSync(picture), pictureBytes)
    assert.deepEqual(tools.requests[0].body, { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
    assert.equal(tools.requests[0].method, 'POST')

    const initialized = fake.requests('initialize')[0].params
    assert.equal(initialized.protocolVersion, 1)
    assert.deepEqual(initialized.clientCapabilities, {
      fs: { readTextFile: false, writeTextFile: false },
      terminal: false,
    })
    assert.equal(initialized.clientInfo.name, 'openkumi')

    const opened = fake.requests('session/new')[0].params
    assert.equal(opened.cwd, fake.expectedCwd)
    assert.deepEqual(opened.mcpServers, [{ type: 'http', name: 'openkumi', url: tools.url, headers: [] }])
    assert.equal(fake.readLog().find((entry) => entry.event === 'started').cwd, fake.expectedCwd)

    const sets = fake.requests('session/set_config_option').map((entry) => entry.params)
    assert.deepEqual(sets, [
      { sessionId: 'ses_new', configId: 'model', value: 'mock/two' },
      { sessionId: 'ses_new', configId: 'effort', value: 'high' },
      { sessionId: 'ses_new', configId: 'mode', value: 'build' },
    ])

    const prompt = fake.requests('session/prompt')[0].params
    assert.deepEqual(prompt, {
      sessionId: 'ses_new',
      prompt: [
        { type: 'text', text: 'SYS', annotations: { audience: ['assistant'] } },
        { type: 'text', text: 'Hi' },
        { type: 'image', data: pictureBytes.toString('base64'), mimeType: 'image/png' },
      ],
    })

    const answered = Object.fromEntries(
      fake
        .readLog()
        .filter((entry) => entry.event === 'permission-answered')
        .map((entry) => [entry.label, entry.result]),
    )
    assert.deepEqual(answered['allowed echo'], { outcome: { outcome: 'selected', optionId: 'once' } })
    assert.deepEqual(answered['websearch on'], { outcome: { outcome: 'selected', optionId: 'once' } })
    assert.deepEqual(answered['unknown shell'], { outcome: { outcome: 'selected', optionId: 'reject' } })
    assert.deepEqual(answered['child session'], { outcome: { outcome: 'selected', optionId: 'reject' } })
    assert.deepEqual(answered['past session'], { outcome: { outcome: 'selected', optionId: 'reject' } })
    assert.deepEqual(answered['persistent only'], { outcome: { outcome: 'cancelled' } })

    assert.deepEqual(events, [
      { type: 'session', id: 'ses_new' },
      { type: 'reasoning_delta', delta: 'think ' },
      { type: 'reasoning_delta', delta: 'more' },
      { type: 'text_delta', delta: 'Hel' },
      { type: 'text_delta', delta: 'lo' },
      { type: 'item', item: { type: 'reasoning', summary: 'think more' } },
      { type: 'item', item: { type: 'message', role: 'assistant', text: 'Hello' } },
      { type: 'text_delta', delta: 'after' },
      { type: 'item', item: { type: 'message', role: 'assistant', text: 'after' } },
      { type: 'item', item: { type: 'web_search_call', action: { query: 'cats' } } },
      { type: 'text_delta', delta: 'done' },
      { type: 'item', item: { type: 'message', role: 'assistant', text: 'done' } },
      { type: 'usage', model: '', input: 100, cached: 40, output: 20 },
    ])
  } finally {
    await tools.close()
  }
})

test('turn resumes the same session without resending history, and ignores disabled search', async () => {
  const fake = setup('resume', {
    sessionId: 'ses_existing',
    configOptions: [
      { id: 'model', category: 'model', currentValue: 'mock/default', options: [{ value: 'mock/default' }, { value: 'mock/other' }] },
      { id: 'effort', category: 'thought_level', currentValue: 'low', options: [{ value: 'low' }] },
      { id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] },
    ],
    updates: [
      notification('ses_existing', textUpdate('resumed')),
      notification('ses_existing', toolUpdate('tool_call', 'search-off', 'websearch', { query: 'hidden' })),
    ],
    promptResult: { stopReason: 'end_turn', usage: { inputTokens: 5, outputTokens: 2 } },
  })

  const events = await collect(
    turn(
      fake.program,
      request(fake.workspace, '', {
        session: 'ses_existing',
        model: 'default',
        effort: 'high',
        instructions: 'SYS',
        input: 'again',
      }),
    ),
  )

  assert.equal(fake.alive(), false)
  assert.equal(fake.requests('session/new').length, 0)
  assert.equal(fake.requests('session/resume').length, 1)
  assert.equal(fake.requests('session/set_config_option').length, 0)
  assert.deepEqual(fake.requests('session/prompt')[0].params, {
    sessionId: 'ses_existing',
    prompt: [
      { type: 'text', text: 'SYS', annotations: { audience: ['assistant'] } },
      { type: 'text', text: 'again' },
    ],
  })
  assert.deepEqual(events, [
    { type: 'session', id: 'ses_existing' },
    { type: 'text_delta', delta: 'resumed' },
    { type: 'item', item: { type: 'message', role: 'assistant', text: 'resumed' } },
    { type: 'usage', model: 'mock/default', input: 5, cached: 0, output: 2 },
  ])
})

test('turn reports missing resume sessions and never silently starts another', async () => {
  const fake = setup('missing', { missingSession: true })
  await assert.rejects(
    collect(turn(fake.program, request(fake.workspace, '', { session: 'ses_gone' }))),
    /OpenCode could not find this conversation/,
  )
  assert.equal(fake.requests('session/new').length, 0)
  assert.equal(fake.requests('session/prompt').length, 0)
  assert.equal(fake.alive(), false)
})

test('turn rejects unoffered models before prompting and cleans up', async () => {
  const fake = setup('bad-model', {
    configOptions: [
      { id: 'model', category: 'model', currentValue: 'mock/one', options: [{ value: 'mock/one' }] },
      { id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] },
    ],
  })
  await assert.rejects(
    collect(turn(fake.program, request(fake.workspace, '', { model: 'mock/missing' }))),
    /The model "mock\/missing" is not offered by OpenCode\./,
  )
  assert.equal(fake.requests('session/set_config_option').length, 0)
  assert.equal(fake.requests('session/prompt').length, 0)
  assert.equal(fake.alive(), false)
})

test('turn fails clearly when ACP lacks HTTP MCP or resume support', async () => {
  const noMcp = setup('no-mcp', {
    initializeResult: {
      ...init,
      agentCapabilities: { ...init.agentCapabilities, mcpCapabilities: { http: false } },
    },
  })
  await assert.rejects(
    collect(turn(noMcp.program, request(noMcp.workspace, ''))),
    /cannot use OpenKumi tools over HTTP MCP/,
  )
  assert.equal(noMcp.requests('session/new').length, 0)
  assert.equal(noMcp.alive(), false)

  const noResume = setup('no-resume', {
    initializeResult: {
      ...init,
      agentCapabilities: { ...init.agentCapabilities, sessionCapabilities: {} },
    },
  })
  await assert.rejects(collect(turn(noResume.program, request(noResume.workspace, ''))), /cannot resume conversations/)
  assert.equal(noResume.requests('session/new').length, 0)
  assert.equal(noResume.alive(), false)
})

test('turn adds the sign-in hint to auth errors and keeps credentials out of errors', async () => {
  const fake = setup('auth', {
    stderr: 'stderr secret sk-stderrissecret987654\n',
    promptError: { code: -32000, message: 'Authentication required for provider; api_key=sk-messageissecret123456' },
  })
  await assert.rejects(collect(turn(fake.program, request(fake.workspace, ''))), (error) => {
    assert.match(error.message, /Sign in with `opencode auth login` in a terminal on this computer\./)
    assert.doesNotMatch(error.message, /sk-messageissecret|sk-stderrissecret/)
    return true
  })
  assert.equal(fake.requests('session/prompt').length, 1)
  assert.equal(fake.alive(), false)
})

test('turn reports an unexpected process exit and does not leak stderr', async () => {
  const fake = setup('crash', {
    stderr: 'stderr secret sk-crashsecret123456\n',
    crashOnPrompt: true,
    exitCode: 7,
  })
  await assert.rejects(collect(turn(fake.program, request(fake.workspace, ''))), (error) => {
    assert.match(error.message, /OpenCode stopped unexpectedly \(exit code 7\)\./)
    assert.doesNotMatch(error.message, /sk-crashsecret/)
    return true
  })
  assert.equal(fake.alive(), false)
})

test('aborting a turn sends session/cancel and ends the child process promptly', async () => {
  const fake = setup('abort', {
    configOptions: [
      { id: 'model', category: 'model', currentValue: 'mock/one', options: [{ value: 'mock/one' }] },
      { id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] },
    ],
    hangPrompt: true,
    updates: [notification('ses_parent', textUpdate('partial'))],
  })
  const controller = new AbortController()
  const events = []
  const began = Date.now()
  let aborted = false
  for await (const event of turn(
    fake.program,
    request(fake.workspace, '', { signal: controller.signal }),
  )) {
    events.push(event)
    if (event.type === 'text_delta' && event.delta === 'partial' && !aborted) {
      aborted = true
      controller.abort()
    }
  }
  assert.equal(aborted, true)
  assert.ok(Date.now() - began < 2500, 'cancelled child should not wait for the full wind-down timeout')
  assert.equal(fake.alive(), false)
  assert.ok(fake.readLog().some((entry) => entry.event === 'notification' && entry.method === 'session/cancel' && entry.params.sessionId === 'ses_parent'))
  assert.deepEqual(events, [
    { type: 'session', id: 'ses_parent' },
    { type: 'text_delta', delta: 'partial' },
  ])
})

test('aborting before a permission request never grants it', async () => {
  const fake = setup('abort-permission', {
    configOptions: [{ id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] }],
    preUpdates: [notification('ses_parent', textUpdate('ready'))],
    permissions: [{ label: 'after abort', params: permissionParams({ sessionId: 'ses_parent' }) }],
  })
  const controller = new AbortController()
  const events = []
  for await (const event of turn(fake.program, request(fake.workspace, '', { signal: controller.signal }))) {
    events.push(event)
    if (event.type === 'text_delta' && event.delta === 'ready') controller.abort()
  }
  assert.equal(fake.alive(), false)
  assert.deepEqual(events, [
    { type: 'session', id: 'ses_parent' },
    { type: 'text_delta', delta: 'ready' },
  ])
  const answered = fake.readLog().filter((entry) => entry.event === 'permission-answered')
  assert.equal(answered.length, 1)
  assert.notEqual(answered[0].result?.outcome?.optionId, 'once')
})

test('refuses fs and terminal requests without leaking payloads in replies or debug logs', async () => {
  const fake = setup('privacy', {
    configOptions: [{ id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] }],
    preUpdates: [notification('ses_parent', textUpdate('before'))],
    permissions: [
      {
        label: 'file read',
        params: {
          sessionId: 'ses_parent',
          toolCall: {
            toolCallId: 'call-file',
            name: 'fs/read_text_file',
            title: 'Read /home/alice/private/notes.txt',
            rawInput: { path: '/home/alice/private/notes.txt', token: 'hidden-secret-value' },
            _meta: { trace: 'metadata-secret-value' },
          },
          options: CHOICE_OPTIONS,
        },
      },
    ],
    clientRequests: [
      { method: 'fs/read_text_file', params: { sessionId: 'ses_parent', path: '/home/alice/private/notes.txt' } },
      { method: 'fs/write_text_file', params: { sessionId: 'ses_parent', path: '/tmp/secret.txt', content: 'secret-body' } },
      { method: 'terminal/create', params: { sessionId: 'ses_parent', command: 'cat /etc/shadow' } },
      { method: 'hidden/unknown token=leak', params: { secret: 'unknown-secret-value' } },
    ],
    rawLines: ['not json hidden-secret-line'],
  })
  const before = process.env.OPENKUMI_DEBUG
  const logged = []
  const originalError = console.error
  process.env.OPENKUMI_DEBUG = '1'
  console.error = (...args) => logged.push(args.join(' '))
  try {
    const events = await collect(turn(fake.program, request(fake.workspace, '')))
    assert.deepEqual(events, [
      { type: 'session', id: 'ses_parent' },
      { type: 'text_delta', delta: 'before' },
      { type: 'item', item: { type: 'message', role: 'assistant', text: 'before' } },
    ])
  } finally {
    console.error = originalError
    if (before === undefined) delete process.env.OPENKUMI_DEBUG
    else process.env.OPENKUMI_DEBUG = before
  }
  assert.equal(fake.alive(), false)
  const log = fake.readLog()
  const answered = log.filter((entry) => entry.event === 'permission-answered')
  assert.deepEqual(answered[0].result, { outcome: { outcome: 'selected', optionId: 'reject' } })
  const replies = log.filter((entry) => entry.event === 'client-answered')
  assert.equal(replies.length, 4)
  for (const reply of replies) {
    assert.equal(reply.result, null)
    assert.deepEqual(reply.error, { code: -32601, message: 'Not available here: use the openkumi tools.' })
  }
  const text = logged.join('\n')
  assert.match(text, /permission refused \(tool-not-allowed\); tool=fs\/read_text_file/)
  assert.match(text, /refused client request method=fs\/read_text_file/)
  assert.match(text, /refused client request method=terminal\/create/)
  assert.match(text, /refused client request method=<invalid>/)
  assert.match(text, /ignored malformed ACP line/)
  assert.doesNotMatch(text, /hidden-secret|metadata-secret|unknown-secret|secret-body|alice|shadow|not json/)
})

test('protocol errors redact paths and credentials while debug logging omits the raw message', async () => {
  const fake = setup('protocol-privacy', {
    promptError: {
      code: -32000,
      message:
        'provider failed at https://user:pass@example.test/v1 key Authorization: Bearer abc123secret /home/alice/private/config.json api_key=sk-protocolsecret123456',
    },
  })
  const before = process.env.OPENKUMI_DEBUG
  const logged = []
  const originalError = console.error
  process.env.OPENKUMI_DEBUG = '1'
  console.error = (...args) => logged.push(args.join(' '))
  try {
    await assert.rejects(collect(turn(fake.program, request(fake.workspace, ''))), (error) => {
      assert.equal(error.message, 'OpenCode refused the request.')
      return true
    })
  } finally {
    console.error = originalError
    if (before === undefined) delete process.env.OPENKUMI_DEBUG
    else process.env.OPENKUMI_DEBUG = before
  }
  assert.equal(fake.alive(), false)
  const text = logged.join('\n')
  assert.match(text, /ACP error response code=-32000/)
  assert.doesNotMatch(text, /user:pass|abc123secret|alice|private|sk-protocolsecret|provider failed/)
})

test('filters deeply marked child updates and ignores child-marked usage', async () => {
  const fake = setup('child-filter', {
    configOptions: [{ id: 'mode', category: 'mode', currentValue: 'build', options: [{ value: 'build' }] }],
    updates: [
      notification('ses_parent', textUpdate('parent ')),
      notification('ses_parent', {
        ...textUpdate('nested child'),
        content: { ...textUpdate('nested child').content, _meta: { 'opencode/child-session': 'ses_child' } },
      }),
      notification('ses_parent', textUpdate('subagent child'), { 'opencode/subagent-session': 'ses_child' }),
      notification('ses_parent', toolUpdate('tool_call', 'child-call', 'websearch', { query: 'hidden' }, { _meta: { nested: { child: true } } })),
      notification('ses_parent', textUpdate('answer')),
    ],
    promptResult: {
      stopReason: 'end_turn',
      _meta: { 'opencode/child-session': 'ses_child' },
      usage: { inputTokens: 10, outputTokens: 5 },
    },
  })
  const events = await collect(turn(fake.program, request(fake.workspace, '', { webSearch: true })))
  assert.equal(fake.alive(), false)
  assert.deepEqual(events, [
    { type: 'session', id: 'ses_parent' },
    { type: 'text_delta', delta: 'parent ' },
    { type: 'text_delta', delta: 'answer' },
    { type: 'item', item: { type: 'message', role: 'assistant', text: 'parent answer' } },
  ])
})
