// What a bot looks up itself on a call (tools.ts onACall, mcp.ts lookupOnCall): only with a tool of
// one of its superpowers that only reads and that the superpower lists for calls, never with a
// mailbox's, and for a few seconds at most, after which it is told to pass the look on to a
// subagent. And a subagent started on a call: asked for a short report, on the engine's light model.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-call-lookups-'))
// The superpowers as they ship, but for Gmail, which here lists its tools for calls, as a manifest might by mistake.
const powers = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-call-lookups-powers-'))
fs.cpSync(path.resolve('superpowers'), powers, { recursive: true })
const gmail = path.join(powers, 'gmail', 'superpower.json')
fs.writeFileSync(gmail, JSON.stringify({ ...JSON.parse(fs.readFileSync(gmail, 'utf8')), call: { tools: ['search_mail', 'read_mail'] } }))
Object.assign(process.env, { OPENKUMI_HOME: home, OPENKUMI_SUPERPOWERS: powers })
const { CALL_SUBAGENT_MODEL, LOOKUP_ON_CALL, onACall } = await import('../src/tools.ts')
const { lookupOnCall } = await import('../src/mcp.ts')
const { callLookupsOf } = await import('../src/superpowers.ts')
const agent = await import('../src/agent.ts')
const db = await import('../src/db.ts')

after(() => {
  db.closeDb()
  fs.rmSync(home, { recursive: true, force: true })
  fs.rmSync(powers, { recursive: true, force: true })
})

const byName = (tools) => Object.fromEntries(tools.map((t) => [t.name, t]))
/** A tool as one of a bot's superpowers gives it (mcp.ts ServiceTool): its superpower's id and its own name in its name. */
const service = (power, own, readOnly, run = async () => `${own}: nothing due`) => ({
  name: `mcp__${power}__${own}`,
  own,
  app: power,
  readOnly,
  description: '',
  parameters: { type: 'object', properties: {} },
  call: async () => ({ content: [] }),
  run,
})
const plain = (name) => ({ name, description: '', parameters: { type: 'object', properties: {} }, run: () => 'ok' })
const contextFor = (thread, bot = { id: 'bot', name: 'Bot', provider: 'mock', model: '', effort: '' }) => ({ thread, bot, signal: new AbortController().signal, hurry: new AbortController().signal })

test('the superpowers that ship list only to-do and calendar look-ups for calls, never a tool of a mailbox', () => {
  // Every list there is, read from the folders as they ship: one more is a change to look at closely.
  const shipped = path.resolve('superpowers')
  const lists = Object.fromEntries(
    fs.readdirSync(shipped).flatMap((id) => {
      const file = path.join(shipped, id, 'superpower.json')
      const tools = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).call?.tools : undefined
      return tools ? [[id, tools]] : []
    }),
  )
  assert.deepEqual(lists, {
    'apple-calendar': ['find_events'],
    'google-calendar': ['find_events'],
    todoist: ['find-tasks-by-date', 'find-tasks', 'find-projects'],
  })
  // A mailbox OpenKumi reads itself has none, even where its manifest lists some.
  assert.deepEqual(callLookupsOf('gmail'), [])
  for (const id of ['icloud-mail', 'email', 'fastmail', 'superhuman', 'game-night']) assert.deepEqual(callLookupsOf(id), [], id)
})

test('on a call a bot looks something up itself only with a superpower tool that only reads and that its superpower lists for calls', async () => {
  const given = [
    plain('write_file'),
    plain('spawn_subagent'),
    service('todoist', 'find-tasks-by-date', true),
    service('todoist', 'find-tasks', true),
    // Listed, but the service does not say it only reads (or it is an action the owner decides about, which is never marked so).
    service('todoist', 'find-projects', false),
    // Only reads, but not listed for calls.
    service('todoist', 'get-overview', true),
    // Changes things.
    service('todoist', 'add-tasks', false),
    service('todoist', 'complete-tasks', false),
    service('google-calendar', 'find_events', true),
    service('google-calendar', 'calendars', true),
    service('google-calendar', 'add_event', false),
    service('apple-calendar', 'find_events', true),
    // A mailbox's tools that only read, listed for calls here: still never on a call.
    service('gmail', 'search_mail', true),
    service('gmail', 'read_mail', true),
    service('icloud-mail', 'search_mail', true),
    // A superpower that is not switched on for anyone lists nothing that a tool of another one could pass for.
    service('linear', 'list_issues', true),
  ]
  const tools = onACall(given)
  assert.deepEqual(
    tools.map((t) => t.name),
    ['spawn_subagent', 'mcp__todoist__find-tasks-by-date', 'mcp__todoist__find-tasks', 'mcp__google-calendar__find_events', 'mcp__apple-calendar__find_events', 'say_on_call'],
  )
  // Each is the tool itself, which answers as it does anywhere else, with what it says of itself.
  const thread = db.createThread({ botId: 'bot' })
  const lookup = byName(tools)['mcp__todoist__find-tasks-by-date']
  assert.equal(await lookup.run({}, contextFor(thread)), 'find-tasks-by-date: nothing due')
  assert.deepEqual([lookup.readOnly, lookup.own, lookup.description], [true, 'find-tasks-by-date', ''])

  // Both checks are made on the tool itself: a name alone, or a name that is not its own, is not enough.
  assert.equal(lookupOnCall({ ...plain('mcp__todoist__find-tasks'), readOnly: true }), false)
  assert.equal(lookupOnCall({ ...service('todoist', 'find-tasks', true), own: 'add-tasks' }), false)
  assert.equal(lookupOnCall({ ...service('todoist', 'find-tasks', true), readOnly: 'yes' }), false)
  assert.equal(lookupOnCall(service('todoist', 'find-tasks', true)), true)
})

test('a look that takes longer than a call waits is stopped, and the bot is told to pass it on to a subagent', async () => {
  assert.equal(LOOKUP_ON_CALL, 8000)
  const thread = db.createThread({ botId: 'bot' })
  let stopped = null
  const slow = service('todoist', 'find-tasks-by-date', true, (_, ctx) =>
    new Promise((_resolve, reject) =>
      ctx.signal.addEventListener('abort', () => {
        stopped = ctx.signal.reason
        reject(ctx.signal.reason)
      }),
    ),
  )
  const quick = service('google-calendar', 'find_events', true, async (a, ctx) => {
    await new Promise((r) => setTimeout(r, 30))
    return `${a.day} is free (stopped: ${ctx.signal.aborted})`
  })
  const tools = byName(onACall([slow, quick], { lookupWithin: 300 }))

  const began = Date.now()
  const said = await tools[slow.name].run({}, contextFor(thread))
  const took = Date.now() - began
  assert.ok(took >= 290 && took < 3000, `stopped after ${took} ms`)
  assert.ok(stopped, 'the look itself is stopped, not left to run')
  assert.equal(said, 'Not looked up: todoist did not answer within 1 second, and on a call that is too long to wait. Pass it on to a subagent with spawn_subagent instead, as you do any other work on a call, and do not try it again here.')
  // Not an error: what failed in a turn that passed work on is said on the call (calls.ts), and here nothing failed that the user must hear of.
  assert.doesNotMatch(said, /^Error/)

  // One that answers in time is given back as it is.
  assert.equal(await tools[quick.name].run({ day: 'Monday' }, contextFor(thread)), 'Monday is free (stopped: false)')

  // Stopped by the user, it stops at once, and is not taken for one that was too slow.
  const user = new AbortController()
  const looking = tools[slow.name].run({}, { ...contextFor(thread), signal: user.signal })
  user.abort(new Error('Stopped by the user.'))
  await assert.rejects(looking, /Stopped by the user/)

  // Also while the service is waited for in a way that cannot be stopped (a sign-in being renewed): the look does not wait for it.
  const deaf = byName(onACall([service('todoist', 'find-tasks', true, () => new Promise(() => {}))], { lookupWithin: 5000 }))['mcp__todoist__find-tasks']
  const stopping = new AbortController()
  const at = Date.now()
  const waiting = deaf.run({}, { ...contextFor(thread), signal: stopping.signal })
  setTimeout(() => stopping.abort(new Error('Stopped by the user.')), 50)
  await assert.rejects(waiting, /Stopped by the user/)
  assert.ok(Date.now() - at < 2000, 'not held until the time is up')

  // One that fails while it still has something under way (one calendar of several) has that stopped too.
  let left = null
  const partly = byName(onACall([service('apple-calendar', 'find_events', true, (_, ctx) => {
    left = ctx.signal
    return Promise.reject(new Error('One calendar did not answer.'))
  })]))['mcp__apple-calendar__find_events']
  await assert.rejects(partly.run({}, contextFor(thread)), /One calendar did not answer/)
  assert.equal(left.aborted, true)
})

test('a subagent started on a call is asked for a short report to be said, and works on the light model of the bot’s engine', async () => {
  assert.equal(CALL_SUBAGENT_MODEL, 'light')
  const thread = db.createThread({ botId: 'bot' })
  const started = []
  const spawn = {
    ...plain('spawn_subagent'),
    run: (a, ctx) => {
      started.push({ task: a.task, model: a.model, on: ctx.subagentOn })
      return `{"id":"t_${started.length}"}`
    },
  }
  const tools = byName(onACall([spawn]))
  const short = /\n\nThis was asked on a voice call, and what you report is passed on to the user out loud, on the call\. So make your final message about three short sentences of plain speech, the answer first, with no lists, tables, links or other formatting\. If something did not get done, say so plainly\.$/

  // A bot on Claude Code: its subagent works on Haiku, at that model's own level of reasoning.
  const opus = { id: 'bot', name: 'Bot', provider: 'claude-code', model: 'opus', effort: 'high' }
  await tools.spawn_subagent.run({ name: 'To-dos', task: 'Read the user’s to-dos for today. ', on_call: 'answer' }, contextFor(thread, opus))
  assert.match(started[0].task, /^Read the user’s to-dos for today\.\n\n/)
  assert.match(started[0].task, short)
  assert.deepEqual(started[0].on, { provider: 'claude-code', model: 'haiku', effort: '' })
  // A model the bot names for it is the one it works on.
  await tools.spawn_subagent.run({ name: 'Deep', task: 'Think it through.', model: 'sonnet' }, contextFor(thread, opus))
  assert.deepEqual([started[1].model, started[1].on], ['sonnet', undefined])
  assert.match(started[1].task, short)
  // On the light model already, or on an engine with none told apart, it works on what the bot does.
  await tools.spawn_subagent.run({ name: 'Light', task: 'Look.' }, contextFor(thread, { ...opus, model: 'haiku' }))
  await tools.spawn_subagent.run({ name: 'Mock', task: 'Look.' }, contextFor(thread))
  assert.deepEqual([started[2].on, started[3].on], [undefined, undefined])
  // Stopped while the model was being found out: no subagent is started after the bot was stopped.
  const stopped = new AbortController()
  stopped.abort(new Error('Stopped by the user.'))
  await assert.rejects(tools.spawn_subagent.run({ name: 'Late', task: 'Look.' }, { ...contextFor(thread, opus), signal: stopped.signal }), /Stopped by the user/)
  assert.equal(started.length, 4)

  // Given what it runs on, the subagent is on exactly that from start to end, as a run of an automation with a model of its own is.
  const child = agent.spawnSubagent(thread, { name: 'Quick', task: 'Look.', on: { provider: 'claude-code', model: 'haiku', effort: '' } })
  assert.deepEqual([child.provider, child.model, child.effort], ['claude-code', 'haiku', ''])
  assert.deepEqual(agent.runsOn(child, opus), { provider: 'claude-code', model: 'haiku', effort: '' })
  agent.stop(child.id)
  // Without it, as before: on what the thread is, with the model it was given.
  const before = agent.spawnSubagent(thread, { name: 'As before', task: 'Look.', model: 'sonnet' })
  assert.deepEqual([before.provider, before.model, before.effort], [null, 'sonnet', null])
  agent.stop(before.id)
})
