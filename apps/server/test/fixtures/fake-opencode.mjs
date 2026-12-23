#!/usr/bin/env node
// Stands in for OpenCode v2.6.6 in tests: `--version`, `auth list --format json`, `models`,
// and the `acp` JSON-RPC server. Defaults are a signed-in OpenCode with demo/sample and
// demo/other models, and an ACP prompt that answers `pong`.
//
// Configure it with a sidecar JSON file named `fake-opencode.json` next to the executable:
//   { "log": "...", "version": "2.6.6", "auth": [...], "models": [...],
//     "exits": { "models": 4 }, "errors": { "models": "..." }, "acp": { ... } }
//
// `FAKE_OPENCODE_LOG` is also honored when set on the fixture's own environment (direct
// invocations only; OpenCode's provider spawns children with a sanitized environment).
//
// `acp` scenario fields (all optional): sessionId, configOptions, initialize (deep-merged over
// the real v2.6.6 capabilities), missingSession, lostSessions, newError, resumeError,
// setConfigError, requireMcp, crashOnPrompt, exitCode, promptError, stderr, delayMs, rawLines,
// preUpdates, updates, thought, reply (default "pong"; empty suppresses it), permissions
// [{ label, params }] sent via session/request_permission, clientRequests [{ label, method,
// params }] sent to the client, hangPrompt (answers cancelled after session/cancel),
// cancelResult, stopReason, usage, promptResult.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'

const rawArgs = process.argv.slice(2)
const self = process.argv[1] ? path.resolve(process.argv[1]) : ''

function fail(message, code = 2) {
  try {
    fs.writeSync(2, `${message}\n`)
  } catch {
    // stderr may already be closed.
  }
  process.exit(code)
}

function loadConfig() {
  if (!self) return {}
  const file = path.join(path.dirname(self), 'fake-opencode.json')
  let exists = false
  try {
    exists = fs.statSync(file).isFile()
  } catch {
    // Sidecar config is optional; defaults apply when it is absent.
  }
  if (!exists) return {}
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('expected a JSON object')
    return parsed
  } catch (error) {
    fail(`fake-opencode: invalid config ${file}: ${error.message}`)
  }
}

const config = loadConfig()
const logPath = process.env.FAKE_OPENCODE_LOG !== undefined ? process.env.FAKE_OPENCODE_LOG : config.log || ''

function appendLog(entry) {
  if (!logPath) return
  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true })
    fs.appendFileSync(logPath, JSON.stringify(entry) + '\n')
  } catch {
    // A test may remove its temporary log directory while a process is exiting.
  }
}

function writeOut(text) {
  try {
    fs.writeSync(1, text)
  } catch {
    // The client closed the pipe; exit when stdin closes or the signal arrives.
  }
}

function writeErr(text) {
  try {
    fs.writeSync(2, text)
  } catch {
    // stderr is drained and never shown, so a closed pipe is fine.
  }
}

const withNewline = (text) => {
  const value = String(text)
  return value === '' || value.endsWith('\n') ? value : value + '\n'
}
const versionNumber = () => String(config.version ?? '2.6.6').replace(/^opencode\s+v?/i, '').replace(/^v(?=\d)/i, '')

function failureFor(kind) {
  const explicit = config.exits?.[kind] ?? config[`${kind}Exit`]
  if (explicit === undefined || explicit === false || explicit === null) return null
  const code = explicit === true ? 1 : Number(explicit)
  if (!code) return null
  const error = config.errors?.[kind] ?? config[`${kind}Error`] ?? `fake OpenCode ${kind} failed\n`
  return { code, error }
}

function runFailure(kind) {
  const failure = failureFor(kind)
  if (!failure) return false
  if (failure.error) writeErr(withNewline(failure.error))
  process.exit(failure.code)
}

function versionText() {
  const raw = config.outputs?.version ?? config.versionOutput
  if (raw !== undefined) return withNewline(raw)
  const value = versionNumber()
  return /^opencode\b/i.test(value) ? withNewline(value) : `opencode v${value}\n`
}

const DEFAULT_AUTH = [{ id: 'opencode', name: 'OpenCode', connections: [{ type: 'oauth' }] }]

function authText(args) {
  const raw = config.outputs?.auth ?? config.authOutput
  if (raw !== undefined) return withNewline(raw)
  const configured = config.auth === undefined || config.auth === null ? DEFAULT_AUTH : config.auth
  if (typeof configured === 'string') return withNewline(configured)
  const entries = Array.isArray(configured) ? configured : DEFAULT_AUTH
  const formatAt = args.indexOf('--format')
  const json = formatAt >= 0 && args[formatAt + 1] === 'json'
  if (json) return JSON.stringify(entries) + '\n'
  if (!entries.length) return 'No authenticated integrations\n'
  return entries.map((entry) => entry?.name ?? entry?.id ?? 'OpenCode').join('\n') + '\n'
}

function modelIds() {
  const configured = config.models === undefined ? ['demo/sample', 'demo/other'] : config.models
  if (Array.isArray(configured)) return configured.map(String).filter(Boolean)
  const text = String(configured).replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/\s/.test(line) && line.includes('/'))
}

function modelsText() {
  const raw = config.outputs?.models ?? config.modelsOutput
  if (raw !== undefined) return withNewline(raw)
  const configured = config.models === undefined ? ['demo/sample', 'demo/other'] : config.models
  const text = Array.isArray(configured) ? configured.join('\n') : String(configured)
  return text ? withNewline(text) : ''
}

// The incoming CLI invocation is part of the request log too.
appendLog({ event: 'cli', pid: process.pid, args: rawArgs, cwd: process.cwd() })

const args = rawArgs.filter((arg) => arg !== '--standalone')
if (args[0] === '--version' && args.length === 1) {
  runFailure('version')
  writeOut(versionText())
  process.exit(0)
}
if (args[0] === 'auth' && args[1] === 'list') {
  runFailure('auth')
  writeOut(authText(args))
  process.exit(0)
}
if (args[0] === 'models' && args.length === 1) {
  runFailure('models')
  writeOut(modelsText())
  process.exit(0)
}
if (args[0] !== 'acp') {
  writeErr(`fake-opencode: unexpected arguments: ${rawArgs.join(' ')}\n`)
  process.exit(2)
}

const scenario = config.acp ?? config.scenario ?? {}
appendLog({ event: 'started', pid: process.pid, cwd: process.cwd() })
if (scenario.stderr) writeErr(String(scenario.stderr))

const version = versionNumber()

function merge(base, override) {
  if (Array.isArray(base) || Array.isArray(override)) return structuredClone(override ?? base)
  if (base && override && typeof base === 'object' && typeof override === 'object') {
    if (Object.keys(override).length === 0) return {}
    const result = { ...base }
    for (const [key, value] of Object.entries(override)) {
      if (value === undefined) continue
      result[key] = key in base ? merge(base[key], value) : value
    }
    return result
  }
  return override === undefined ? structuredClone(base) : structuredClone(override)
}

const defaultInitialize = {
  protocolVersion: 1,
  authMethods: [{ id: 'opencode-login', name: 'OpenCode login' }],
  agentCapabilities: {
    loadSession: true,
    mcpCapabilities: { http: true, sse: false },
    promptCapabilities: { embeddedContext: true, image: true },
    sessionCapabilities: { resume: {} },
    _meta: { 'opencode/child-session-updates': true },
  },
  _meta: { steering: { supported: true } },
  agentInfo: { name: 'OpenCode', version },
}

function defaultConfigOptions() {
  const ids = modelIds()
  const offered = ids.length ? ids : ['demo/sample']
  return [
    {
      id: 'model',
      category: 'model',
      type: 'select',
      currentValue: offered[0],
      options: offered.map((value) => ({ value, name: value.replace('/', ' / ') })),
    },
    {
      id: 'effort',
      category: 'thought_level',
      type: 'select',
      currentValue: 'default',
      options: [
        { value: 'low', name: 'Low' },
        { value: 'default', name: 'Default' },
        { value: 'high', name: 'High' },
      ],
    },
    {
      id: 'mode',
      category: 'mode',
      type: 'select',
      currentValue: 'build',
      options: [
        { value: 'build', name: 'Build' },
        { value: 'plan', name: 'Plan' },
      ],
    },
  ]
}

let sessionId = ''
let opened = null
let configs = []
let activeTurn = null
let serverId = 0
const waiting = new Map()

const send = (message) => writeOut(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const labelEntry = (entry) => ({
  pid: process.pid,
  ...entry,
})

function emitUpdate(entry) {
  if (!entry || typeof entry !== 'object') return
  if (entry.update && typeof entry.update === 'object' && !entry.sessionUpdate) {
    send({
      method: 'session/update',
      params: {
        sessionId: entry.sessionId ?? sessionId,
        update: structuredClone(entry.update),
        ...(entry._meta ? { _meta: structuredClone(entry._meta) } : {}),
      },
    })
    return
  }
  const { sessionId: target, ...update } = entry
  send({ method: 'session/update', params: { sessionId: target ?? sessionId, update: structuredClone(update) } })
}

function askClient(method, params, label) {
  const id = `srv-${++serverId}`
  return new Promise((resolve) => {
    waiting.set(id, { resolve, method, label })
    send({ id, method, params })
  })
}

function offeredValues(choice) {
  if (!Array.isArray(choice?.options)) return []
  return choice.options.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    if (Array.isArray(entry.options)) return entry.options.map((item) => item?.value).filter((value) => typeof value === 'string')
    return typeof entry.value === 'string' ? [entry.value] : []
  })
}

function currentConfigOptions() {
  if (Array.isArray(scenario.configOptions)) return structuredClone(scenario.configOptions)
  return defaultConfigOptions()
}

function isLostSession(id) {
  if (scenario.missingSession === true) return true
  const lost = scenario.lostSessions ?? scenario.lostSession
  if (Array.isArray(lost)) return lost.includes(id)
  return typeof lost === 'string' && lost === id
}

function validatePrompt(params) {
  if (!params || typeof params !== 'object') return 'Invalid params: missing prompt parameters'
  if (!Array.isArray(params.prompt)) return 'Invalid params: prompt must be an array'
  for (const block of params.prompt) {
    if (!block || typeof block !== 'object') return 'Invalid params: prompt block must be an object'
    if (block.type === 'text') {
      if (typeof block.text !== 'string') return 'Invalid params: text block needs text'
      if (block.annotations !== undefined && !Array.isArray(block.annotations?.audience)) return 'Invalid params: text annotations need an audience array'
    } else if (block.type === 'image') {
      if (typeof block.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(block.data)) return 'Invalid params: image block needs base64 data'
      if (typeof block.mimeType !== 'string' || !block.mimeType.startsWith('image/')) return 'Invalid params: image block needs an image mime type'
    } else {
      return `Invalid params: unsupported prompt block ${String(block.type)}`
    }
  }
  const servers = opened?.mcpServers
  if (servers !== undefined && !Array.isArray(servers)) return 'Invalid params: mcpServers must be an array'
  for (const server of servers ?? []) {
    if (!server || typeof server !== 'object' || typeof server.type !== 'string' || typeof server.name !== 'string') {
      return 'Invalid params: invalid MCP server registration'
    }
    if (server.type === 'http' && typeof server.url !== 'string') return 'Invalid params: HTTP MCP server needs a url'
  }
  if (scenario.requireMcp) {
    const registered = (servers ?? []).some((server) => server.type === 'http' && server.name === 'openkumi' && typeof server.url === 'string' && server.url)
    if (!registered) return 'Invalid params: OpenKumi MCP server is not registered'
  }
  return ''
}

function promptResult() {
  if (scenario.promptResult !== undefined) return structuredClone(scenario.promptResult)
  const result = { stopReason: scenario.stopReason ?? 'end_turn' }
  const usage = scenario.usage === undefined ? { inputTokens: 12, cachedReadTokens: 0, outputTokens: 1, totalTokens: 13 } : scenario.usage
  if (usage) result.usage = structuredClone(usage)
  return result
}

async function handlePrompt(id, params) {
  if (scenario.crashOnPrompt) {
    const code = Number(scenario.exitCode ?? 3) || 3
    process.exit(code)
  }
  if (scenario.promptError) {
    send({ id, error: structuredClone(scenario.promptError) })
    return
  }
  const invalid = validatePrompt(params)
  if (invalid) {
    send({ id, error: { code: -32602, message: invalid } })
    return
  }

  const turn = { cancelled: false, cancelResolve: null }
  activeTurn = turn
  const cancelled = new Promise((resolve) => {
    turn.cancelResolve = resolve
    if (turn.cancelled) resolve(true)
  })
  const cancelledResult = () => structuredClone(scenario.cancelResult ?? { stopReason: 'cancelled' })

  if (scenario.delayMs !== undefined) await Promise.race([sleep(Number(scenario.delayMs) || 0), cancelled])
  if (turn.cancelled) {
    send({ id, result: cancelledResult() })
    activeTurn = null
    return
  }

  for (const line of scenario.rawLines ?? []) writeOut(String(line) + '\n')
  for (const update of scenario.preUpdates ?? []) emitUpdate(update)

  for (const permission of scenario.permissions ?? []) {
    const raw = permission?.params ?? permission
    const request = { ...(raw && typeof raw === 'object' ? raw : {}) }
    if (request.sessionId === undefined) request.sessionId = sessionId
    const response = await askClient('session/request_permission', request, permission?.label)
    appendLog(
      labelEntry({
        event: 'permission-answered',
        id: response.id,
        ...(permission?.label ? { label: permission.label } : {}),
        result: response.result ?? null,
        ...(response.error ? { error: response.error } : {}),
      }),
    )
  }

  for (const request of scenario.clientRequests ?? []) {
    if (!request || typeof request.method !== 'string') continue
    const response = await askClient(request.method, request.params ?? {}, request.label)
    appendLog(
      labelEntry({
        event: 'client-answered',
        id: response.id,
        method: request.method,
        ...(request.label ? { label: request.label } : {}),
        result: response.result ?? null,
        ...(response.error ? { error: response.error } : {}),
      }),
    )
  }

  for (const update of scenario.updates ?? []) emitUpdate(update)
  if (scenario.thought) {
    emitUpdate({ sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: String(scenario.thought) } })
  }
  const reply = scenario.reply === undefined ? 'pong' : scenario.reply
  if (reply !== null && reply !== '' && reply !== false) {
    emitUpdate({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: String(reply) } })
  }

  if (scenario.hangPrompt || scenario.hang) {
    await cancelled
    send({ id, result: cancelledResult() })
    activeTurn = null
    return
  }
  if (turn.cancelled) {
    send({ id, result: cancelledResult() })
    activeTurn = null
    return
  }
  send({ id, result: promptResult() })
  activeTurn = null
}

function handleRequest(message) {
  const { id, method, params = {} } = message
  if (method === 'initialize') {
    const override = scenario.initialize ?? scenario.initializeResult ?? {}
    send({ id, result: override && Object.keys(override).length ? merge(defaultInitialize, override) : structuredClone(defaultInitialize) })
    return
  }
  if (method === 'session/new') {
    if (scenario.newError) {
      send({ id, error: structuredClone(scenario.newError) })
      return
    }
    sessionId = scenario.sessionId === undefined ? 'ses_fake' : String(scenario.sessionId)
    opened = { method, cwd: params.cwd, mcpServers: params.mcpServers ?? [] }
    configs = currentConfigOptions()
    send({ id, result: { sessionId, configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/resume') {
    if (scenario.resumeError) {
      send({ id, error: structuredClone(scenario.resumeError) })
      return
    }
    if (isLostSession(params.sessionId)) {
      send({ id, error: { code: -32602, message: `Invalid params: session not found: ${String(params.sessionId ?? '')}` } })
      return
    }
    if (typeof params.sessionId !== 'string' || !params.sessionId) {
      send({ id, error: { code: -32602, message: 'Invalid params: missing sessionId' } })
      return
    }
    sessionId = params.sessionId
    opened = { method, cwd: params.cwd, mcpServers: params.mcpServers ?? [] }
    configs = currentConfigOptions()
    send({ id, result: { configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/set_config_option') {
    if (scenario.setConfigError) {
      send({ id, error: structuredClone(scenario.setConfigError) })
      return
    }
    const choice = configs.find((entry) => entry.id === params.configId) ?? configs.find((entry) => entry.category === params.configId)
    if (!choice || !offeredValues(choice).includes(params.value)) {
      send({ id, error: { code: -32602, message: `Invalid params: setting not found: ${String(params.configId)}=${String(params.value)}` } })
      return
    }
    choice.currentValue = params.value
    if (params.configId === 'model' && Array.isArray(scenario.modelConfigOptions)) {
      configs = structuredClone(scenario.modelConfigOptions)
    }
    send({ id, result: { configOptions: structuredClone(configs) } })
    return
  }
  if (method === 'session/prompt') {
    void handlePrompt(id, params)
    return
  }
  send({ id, error: { code: -32601, message: `Unknown method: ${String(method)}` } })
}

function handleLine(line) {
  let message
  try {
    message = JSON.parse(line)
  } catch {
    appendLog(labelEntry({ event: 'bad-line' }))
    return
  }
  if (!message || typeof message !== 'object') {
    appendLog(labelEntry({ event: 'bad-line' }))
    return
  }
  if (typeof message.method === 'string') {
    if (message.id !== undefined && message.id !== null) {
      appendLog(labelEntry({ event: 'request', id: message.id, method: message.method, params: message.params }))
      handleRequest(message)
    } else {
      appendLog(labelEntry({ event: 'notification', method: message.method, params: message.params }))
      if (message.method === 'session/cancel' && activeTurn) {
        activeTurn.cancelled = true
        activeTurn.cancelResolve?.(true)
      }
    }
    return
  }
  if (message.id === undefined || message.id === null) return
  const pending = waiting.get(message.id)
  if (pending) waiting.delete(message.id)
  appendLog(
    labelEntry({
      event: 'response',
      id: message.id,
      ...(pending?.method ? { method: pending.method } : {}),
      ...(pending?.label ? { label: pending.label } : {}),
      ...(message.error !== undefined ? { error: message.error } : { result: message.result ?? null }),
    }),
  )
  pending?.resolve(message)
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
input.on('line', (line) => {
  if (!line.trim()) return
  handleLine(line)
})
input.on('close', () => {
  appendLog(labelEntry({ event: 'stdin-closed' }))
  process.exit(0)
})
