// One disposable shell per call. Only the server sees the workspace. It copies selected
// inputs in, then publishes a new folder of ordinary files after a successful exit.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { BASE, emit, privateDir, workspaceDir } from '../config.ts'
import { inFile } from '../secrets.ts'
import { enabledSuperpowers, onSwitched } from '../superpowers.ts'
import type { Tool } from '../tools.ts'
import { ensureKit, kitProblem } from '../video/kits.ts'
import { nodeProgram } from '../video/remotion.ts'
import { readMade, runBoxed, runFolder } from '../video/run.ts'
import * as ws from '../workspace.ts'

const worker = path.join(import.meta.dirname, 'worker.mjs')
const maxEntries = 500
const maxBytes = 20_000_000
// just-bash transfers each Python file in one fixed-size shared buffer.
const maxFileBytes = 8 * 1024 * 1024

/** Only Electron needs files alongside its executable. Never grant the entire bin directory. */
function runtimeFiles(node: ReturnType<typeof nodeProgram>): string[] {
  if (node.read.endsWith('.app')) return [path.join(node.read, 'Contents', 'Frameworks')]
  if (process.platform !== 'linux' || !process.versions.electron) return []
  const runtime = /^(?:lib[\w.-]+\.so(?:\.\d+)*|icudtl\.dat|(?:v8_context_snapshot|snapshot_blob)\.bin)$/
  return fs.readdirSync(node.read).filter((name) => runtime.test(name)).map((name) => path.join(node.read, name))
}

/** Workspace paths must keep their exact meaning in the virtual filesystem and on disk. */
function checked(botId: string, rel: string) {
  if (typeof rel !== 'string' || (rel !== 'files' && !rel.startsWith('files/')) || rel.length > 1024 || rel.split('/').length > 24) {
    throw new Error('Use paths under files/ in your workspace.')
  }
  const target = ws.resolve(botId, rel)
  if (target.rel !== rel) throw new Error('Use plain relative paths under files/.')
  return target.abs
}

/** Refuse links in any component, including links back into a different part of this workspace. */
function checkParents(botId: string, rel: string) {
  let at = workspaceDir(botId)
  for (const component of rel.split('/').slice(0, -1)) {
    at = path.join(at, component)
    const stat = fs.lstatSync(at, { throwIfNoEntry: false })
    if (!stat) throw new Error(`No file or folder at ${rel}.`)
    if (!stat.isDirectory()) throw new Error('Shell cannot follow links or read special files.')
  }
}

function copyInputs(botId: string, paths: string[], scratch: string) {
  const inputs: { path: string; dir: boolean }[] = []
  const seen = new Set<string>()
  let remaining = maxBytes
  function visit(rel: string) {
    if (seen.has(rel)) return
    if (seen.size >= maxEntries) throw new Error('Give Shell at most 500 files and folders.')
    seen.add(rel)
    const file = checked(botId, rel)
    checkParents(botId, rel)
    const stat = fs.lstatSync(file, { throwIfNoEntry: false })
    if (!stat) throw new Error(`No file or folder at ${rel}.`)
    if (stat.isDirectory()) {
      inputs.push({ path: rel, dir: true })
      const dir = fs.opendirSync(file)
      try {
        for (let entry; (entry = dir.readSync()); ) visit(rel + '/' + entry.name)
      } finally {
        dir.closeSync()
      }
    } else {
      if (!stat.isFile() || stat.nlink !== 1) throw new Error('Shell can only copy ordinary files without links.')
      if (stat.size > remaining) throw new Error('Give Shell at most 20 MB of inputs.')
      if (stat.size > maxFileBytes) throw new Error(`Shell accepts files up to 8 MiB each. Split ${rel} into smaller files.`)
      const data = readMade(path.dirname(file), file, Math.min(remaining, maxFileBytes))
      if (inFile(botId, rel, data)) throw new Error('An input contains a saved secret.')
      remaining -= data.length
      fs.writeFileSync(path.join(scratch, 'input-' + inputs.length), data, { flag: 'wx' })
      inputs.push({ path: rel, dir: false })
    }
  }
  // list_files shows a trailing slash for folders.
  for (const rel of paths) visit(typeof rel === 'string' ? rel.replace(/\/$/, '') : rel)
  return inputs
}

/** Build the entire result outside the workspace. Validate even names from the interpreter. */
function save(botId: string, scratch: string, files: string[]) {
  if (files.length === 0) return 'No files saved.\n'
  const folder = 'files/shell-' + crypto.randomBytes(8).toString('hex')
  const target = checked(botId, folder)
  fs.mkdirSync(privateDir(botId), { recursive: true })
  const staging = fs.mkdtempSync(path.join(privateDir(botId), 'shell-'))
  let remaining = maxBytes
  try {
    for (const [i, name] of files.entries()) {
      if (typeof name !== 'string' || !name || name.split('/').some((part) => part.startsWith('.'))) throw new Error('Use visible file and folder names under out/.')
      checked(botId, folder + '/' + name)
      const data = readMade(scratch, path.join(scratch, 'output-' + i), Math.min(remaining, maxFileBytes))
      if (inFile(botId, name, data)) throw new Error('An output contains a saved secret.')
      remaining -= data.length
      const file = path.join(staging, name)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, data, { flag: 'wx', mode: 0o600 })
    }
    fs.mkdirSync(path.join(workspaceDir(botId), 'files'), { recursive: true })
    checkParents(botId, folder)
    if (fs.lstatSync(target, { throwIfNoEntry: false })) throw new Error('The output folder is already taken.')
    fs.renameSync(staging, target)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('Output names conflict on this computer. Use distinct names even when ignoring case.')
    throw error
  } finally {
    fs.rmSync(staging, { recursive: true, force: true })
  }
  emit({ type: 'files.changed', botId })
  const paths = files.slice(0, 10).map((name) => folder + '/' + name)
  return `Saved ${files.length} ${files.length === 1 ? 'file' : 'files'} in ${folder}/\n${paths.join('\n')}${files.length > paths.length ? '\n…' : ''}\n`
}

async function execute(botId: string, command: string, paths: string[], timeoutMs: number, signal: AbortSignal) {
  signal.throwIfAborted()
  // The Linux sandbox mounts only resolved paths, even for a linked data or tools folder.
  const scratch = fs.realpathSync(runFolder('shell-'))
  try {
    const inputs = copyInputs(botId, paths, scratch)
    // The verified download is shared. Stopping this turn stops waiting for it.
    const installed = await new Promise<string>((resolve, reject) => {
      const stop = () => reject(signal.reason)
      signal.addEventListener('abort', stop, { once: true })
      ensureKit('shell').then(resolve, reject).finally(() => signal.removeEventListener('abort', stop))
    })
    signal.throwIfAborted()
    const kit = fs.realpathSync(installed)
    fs.writeFileSync(path.join(scratch, 'job.json'), JSON.stringify({ command, inputs, kit, timeoutMs, maxEntries, maxBytes, maxFileBytes }))
    const node = nodeProgram()
    // The JS heap and WebAssembly memory are separate. 4,096 WASM pages are 256 MiB.
    const result = await runBoxed(node.exe, ['--max-old-space-size=256', '--wasm-max-mem-pages=4096', worker], {
      box: { runtimeOnly: true, read: [worker, kit], write: [scratch], run: [node.exe], code: runtimeFiles(node), network: 'none', closed: [BASE] },
      cwd: scratch,
      env: { HOME: scratch, TMPDIR: scratch, ELECTRON_RUN_AS_NODE: '1', OPENSSL_CONF: '/dev/null' },
      timeoutMs,
      signal,
    })
    signal.throwIfAborted()
    if (result.timedOut) throw new Error(`Shell stopped after ${timeoutMs / 1000} ${timeoutMs === 1000 ? 'second' : 'seconds'}. No files saved.`)
    if (result.code !== 0) throw new Error('The sandboxed interpreter stopped unexpectedly. No files saved.')
    const report = JSON.parse(readMade(scratch, path.join(scratch, 'result.json'), 1_000_000).toString())
    if (typeof report?.error === 'string') throw new Error(report.error)
    const { exitCode, stdout, stderr, files } = report
    if (!Number.isInteger(exitCode) || typeof stdout !== 'string' || typeof stderr !== 'string' || !Array.isArray(files) || files.length > maxEntries) {
      throw new Error('Invalid result from Shell.')
    }
    const status = exitCode === 0 ? 'Exit 0.\n' + save(botId, scratch, files) : `Error: Exit ${exitCode}. No files saved.\n`
    return status + (stderr ? 'stderr:\n' + stderr + '\n' : '') + (stdout ? 'stdout:\n' + stdout : '')
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

export const runCommand: Tool = {
  name: 'run_command',
  description: 'Run a Bash-compatible script offline in a fresh virtual filesystem with Python 3, jq and sqlite3. No host commands, installs or network. ' +
    'Only the requested copies under files/ are present. Write new results in out/ to save them in a fresh workspace folder on exit 0. All other changes disappear. ' +
    'Up to 8 MiB per file, 500 entries and 20 MB total each way.',
  parameters: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell script, including pipelines or Python heredocs.', maxLength: 32_000 },
      inputs: { type: 'array', items: { type: 'string' }, maxItems: maxEntries, description: 'Workspace files or folders to copy at the same relative paths, e.g. ["files/sales.csv"].' },
      timeout_seconds: { type: 'integer', minimum: 1, maximum: 60, description: 'Time limit in seconds, default 30.' },
    },
    required: ['command'],
    additionalProperties: false,
  },
  async run({ command, inputs = [], timeout_seconds = 30 }, ctx) {
    const id = ctx.bot.id
    // A provider can retain a tool list for the whole turn. Check again at the point of use.
    if (!enabledSuperpowers(id).includes('shell')) throw new Error('Shell is not active for this bot.')
    const why = kitProblem('shell')
    if (why) throw new Error(why)
    if (typeof command !== 'string' || !command.trim() || command.length > 32_000 || command.includes('\0')) throw new Error('Give a command of up to 32,000 characters.')
    if (!Array.isArray(inputs) || inputs.length > maxEntries) throw new Error('Give a list of at most 500 inputs.')
    if (!Number.isInteger(timeout_seconds) || timeout_seconds < 1 || timeout_seconds > 60) throw new Error('Choose a timeout of 1 to 60 seconds.')
    const off = new AbortController()
    const unsubscribe = onSwitched((botId, power, on) => {
      if (botId === id && power === 'shell' && !on) off.abort()
    })
    try {
      return await execute(id, command, inputs, timeout_seconds * 1000, AbortSignal.any([ctx.signal, off.signal]))
    } catch (error) {
      if (off.signal.aborted) throw new Error('Shell was switched off. No files saved.')
      // Host filesystem errors embed the absolute path, including the owner's account name.
      if (error instanceof Error && 'path' in error && 'code' in error) throw new Error(`Shell could not access a file (${error.code}).`)
      throw error
    } finally {
      unsubscribe()
    }
  },
}
