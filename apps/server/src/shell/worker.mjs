// The only program the OS box runs. The command is data for just-bash, never an argument
// to the host shell. Its filesystem (including Python's) lives entirely in memory.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const job = JSON.parse(fs.readFileSync('job.json', 'utf8'))
const { Bash } = await import(pathToFileURL(path.join(job.kit, 'node_modules/just-bash/dist/bundle/index.js')))
const cwd = '/work'
const bash = new Bash({
  cwd,
  python: true,
  executionLimitProfile: 'hardened',
  executionLimits: {
    maxExecutionTimeMs: job.timeoutMs,
    maxPythonTimeoutMs: job.timeoutMs,
    maxSqliteTimeoutMs: job.timeoutMs,
    maxFileSystemBytes: 96_000_000,
    maxArchiveBytes: 64_000_000,
    maxArchiveEntries: 2000,
    // This also sets Python's maximum file length. Larger writes can otherwise fail
    // only at close, when Python can ignore the error and exit 0 with an empty file.
    maxStringLength: job.maxFileBytes,
    // Pipes and redirects use this budget too. Clip only the final reply below.
    maxOutputSize: job.maxBytes,
    // Several commands count each CSV row as at least one iteration.
    maxLoopIterations: 100_000,
    maxCommandCount: 200_000,
    maxAwkIterations: 100_000,
    maxSedIterations: 100_000,
    maxJqIterations: 1_000_000,
    maxWorkUnits: 5_000_000,
  },
})

async function run() {
  const vfs = bash.fs
  for (const dir of ['files', 'out']) await vfs.mkdir(cwd + '/' + dir, { recursive: true })
  for (const [i, input] of job.inputs.entries()) {
    const file = cwd + '/' + input.path
    await vfs.mkdir(input.dir ? file : path.posix.dirname(file), { recursive: true })
    if (!input.dir) await vfs.writeFile(file, fs.readFileSync('input-' + i))
  }

  const { stdout, stderr, exitCode } = await bash.exec(job.command)
  const clip = (s) => s.length > 16_000 ? s.slice(0, 16_000) + '\n… [output truncated]' : s
  const files = []
  let bytes = 0
  let entries = 0
  // Only indexes become host filenames. The server independently checks every name and byte count.
  async function exportFiles(dir, depth) {
    if (depth > 20) throw new Error('The output folders are nested too deeply.')
    for (const name of await vfs.readdir(cwd + '/out' + dir)) {
      if (++entries > job.maxEntries) throw new Error('Too many output files and folders.')
      const rel = dir + '/' + name
      const file = cwd + '/out' + rel
      const stat = await vfs.lstat(file)
      if (stat.isDirectory) await exportFiles(rel, depth + 1)
      else {
        if (!stat.isFile || stat.isSymbolicLink) throw new Error('Only regular files can be saved from out/.')
        const data = await vfs.readFileBuffer(file)
        if (data.length > job.maxFileBytes) throw new Error('Keep each output file at or below 8 MiB.')
        if ((bytes += data.length) > job.maxBytes) throw new Error('Output files exceed the size limit.')
        fs.writeFileSync('output-' + files.length, data, { flag: 'wx' })
        files.push(rel.slice(1))
      }
    }
  }
  if (exitCode === 0 && await vfs.exists(cwd + '/out')) {
    if (!(await vfs.lstat(cwd + '/out')).isDirectory) throw new Error('out/ must be a directory.')
    await exportFiles('', 0)
  }
  return { stdout: clip(stdout), stderr: clip(stderr), exitCode, files }
}

try {
  fs.writeFileSync('result.json', JSON.stringify(await run()), { flag: 'wx' })
} catch (error) {
  fs.writeFileSync('result.json', JSON.stringify({ error: String(error.message).slice(0, 1000) }), { flag: 'wx' })
}
