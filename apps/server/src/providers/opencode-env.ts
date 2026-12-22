import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { HOME } from '../config.ts'
import type { TurnRequest } from './types.ts'

/** Variables passed through to OpenCode; everything else (provider keys, proxies, OPENCODE_*, Node/LD hooks) is dropped. */
const POSIX_ENV = new Set(['PATH', 'LANG', 'LANGUAGE', 'LC_ALL', 'LC_CTYPE', 'LC_MESSAGES', 'TZ'])
const WINDOWS_ENV = new Set([
  'path',
  'pathext',
  'systemroot',
  'systemdrive',
  'comspec',
  'windir',
  'number_of_processors',
  'processor_architecture',
  'os',
  'lang',
  'language',
  'lc_all',
  'lc_ctype',
  'lc_messages',
  'tz',
])

const CONFIG_FILE = 'opencode.json'
const CONFIG_DIR = 'opencode'

function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {}
  const windows = process.platform === 'win32'
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue
    if (windows ? WINDOWS_ENV.has(key.toLowerCase()) : POSIX_ENV.has(key)) env[key] = value
  }
  return env
}

/**
 * The user's existing OpenCode data root. Phase 1 is experimental and shares this directory so
 * stored login credentials, including logout/revocation, stay authoritative without copying them.
 * Only an absolute XDG_DATA_HOME is used; a relative value is ignored per the XDG spec.
 */
function sharedDataHome(): string {
  const given = process.env.XDG_DATA_HOME
  if (given && path.isAbsolute(given)) return path.resolve(given)
  return path.join(os.homedir(), '.local', 'share')
}

/** Makes one directory for this OpenCode instance owner-only, refusing to follow an existing symlink. */
function ensurePrivateDir(dir: string): void {
  let stat: fs.Stats | undefined
  try {
    stat = fs.lstatSync(dir)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  if (stat) {
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`${dir} is not a directory, so OpenCode cannot use it privately`)
  } else {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  }
  const made = fs.lstatSync(dir)
  if (!made.isDirectory() || made.isSymbolicLink()) throw new Error(`${dir} is not a private directory`)
  fs.chmodSync(dir, 0o700)
}

/** Writes the generated config beside its destination and replaces the old file atomically. */
function writeAtomic(file: string, contents: string): void {
  const temporary = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${crypto.randomBytes(8).toString('hex')}.tmp`)
  let descriptor: number | undefined
  try {
    descriptor = fs.openSync(temporary, 'wx', 0o600)
    fs.fchmodSync(descriptor, 0o600)
    fs.writeFileSync(descriptor, contents, 'utf8')
    fs.fsyncSync(descriptor)
    fs.closeSync(descriptor)
    descriptor = undefined
    fs.renameSync(temporary, file)
  } catch (error) {
    if (descriptor !== undefined) {
      try {
        fs.closeSync(descriptor)
      } catch {
        // The original error is the useful one.
      }
    }
    try {
      fs.rmSync(temporary, { force: true })
    } catch {
      // Same: report the write or rename failure, not cleanup noise.
    }
    throw error
  }
}

function generatedConfig(webSearch: boolean) {
  return {
    $schema: 'https://opencode.ai/config.json',
    update: 'disable',
    share: 'disabled',
    plugins: [],
    mcp: { servers: {} },
    permissions: [
      { action: '*', resource: '*', effect: 'deny' },
      { action: 'openkumi_*', resource: '*', effect: 'ask' },
      ...(webSearch ? [{ action: 'websearch', resource: '*', effect: 'ask' }] : []),
    ],
  }
}

function launchEnv(root: string): NodeJS.ProcessEnv {
  const tmp = path.join(root, 'tmp')
  return {
    ...cleanEnv(),
    HOME: path.join(root, 'home'),
    XDG_CONFIG_HOME: path.join(root, 'config'),
    XDG_DATA_HOME: sharedDataHome(),
    XDG_STATE_HOME: path.join(root, 'state'),
    XDG_CACHE_HOME: path.join(root, 'cache'),
    TMPDIR: tmp,
    TMP: tmp,
    TEMP: tmp,
    OPENCODE_CONFIG_PROJECT_DISABLE: '1',
    OPENCODE_DISABLE_PROJECT_CONFIG: '1',
    OPENCODE_DISABLE_AUTOUPDATE: '1',
  }
}

function prepareRoot(root: string, webSearch: boolean): NodeJS.ProcessEnv {
  ensurePrivateDir(path.dirname(root))
  ensurePrivateDir(root)
  ensurePrivateDir(path.join(root, 'home'))
  ensurePrivateDir(path.join(root, 'config'))
  const configDir = path.join(root, 'config', CONFIG_DIR)
  ensurePrivateDir(configDir)
  ensurePrivateDir(path.join(root, 'state'))
  ensurePrivateDir(path.join(root, 'cache'))
  ensurePrivateDir(path.join(root, 'tmp'))
  writeAtomic(path.join(configDir, CONFIG_FILE), JSON.stringify(generatedConfig(webSearch), null, 2) + '\n')
  return launchEnv(root)
}

/**
 * Prepares a bot's stable, private OpenCode environment for one turn and returns its cwd and env.
 * The caller should run `opencode acp` in `cwd` with exactly `env` (do not merge `process.env`).
 */
export async function prepare(req: TurnRequest): Promise<{ cwd: string; env: NodeJS.ProcessEnv }> {
  const cwd = path.resolve(req.cwd, '..', 'private', 'opencode')
  const env = prepareRoot(cwd, req.webSearch)
  return { cwd, env }
}

/**
 * Environment for OpenCode discovery/auth/model commands (`--standalone` in Phase 1).
 * Uses a stable private directory and the same shared OpenCode data root as `prepare`.
 */
export async function discoveryEnv(): Promise<NodeJS.ProcessEnv> {
  const root = path.join(HOME, 'private', 'opencode-discovery')
  return prepareRoot(root, false)
}
