// A bot's browser that nobody has used for a while is closed, to give back its memory, against a
// real (headless) Chrome. It opens again when the bot browses, still signed in, and is left open
// while a window is still wanted: its thread at work, its owner in control, asked or watching.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

process.env.OPENKUMI_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-idle-'))
// Where the vault's key goes in a test, instead of the keychain of whoever runs it.
process.env.OPENKUMI_VAULT_KEYS = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-idle-keys-'))
process.env.OPENKUMI_TELEMETRY = 'off'
const { browserFor, stopAllBrowsers } = await import('../src/browser.ts')

after(() => stopAllBrowsers())

const nobodyAtWork = () => false
const windowOf = (browser, threadId) => browser.state().windows.find((w) => w.threadId === threadId)

test('a hidden browser nobody has used closes, and opens again still signed in', async () => {
  const browser = browserFor('idle-closes')
  await browser.pageFor('chat', true)
  // A cookie with no end date, which Chrome forgets when it closes: how many sites keep a sign-in.
  await browser.context.addCookies([{ name: 'session', value: 'signed-in', domain: 'example.test', path: '/' }])

  assert.equal(await browser.closeIfIdle(60_000, nobodyAtWork), false, 'used just now, so not closed')
  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), true)
  assert.equal(browser.state().running, false)
  assert.equal(browser.context, null)

  const page = await browser.pageFor('chat', true)
  assert.equal(await page.evaluate(() => 1 + 1), 2)
  const cookies = await browser.context.cookies('https://example.test/')
  assert.ok(cookies.some((c) => c.name === 'session' && c.value === 'signed-in'), 'the sign-in came back with it')
})

test('a browser is left open while one of its windows is still wanted', async () => {
  const browser = browserFor('idle-wanted')
  await browser.pageFor('chat', true)
  const win = windowOf(browser, 'chat')
  const tab = browser.state().tabs.find((t) => t.windowId === win.id)

  assert.equal(await browser.closeIfIdle(0, (thread) => thread === 'chat'), false, 'its thread is at work')

  browser.take(win.id, 'viewer')
  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), false, 'its owner has control')
  browser.give(win.id, 'viewer')

  const unwatch = await browser.subscribe(tab.id, () => {})
  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), false, 'someone watches it')
  unwatch()

  const stop = new AbortController()
  const asking = browser.ask('chat', true, 'Sign in', stop.signal, 60_000)
  while (!windowOf(browser, 'chat').request) await new Promise((done) => setTimeout(done, 10))
  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), false, 'the bot waits for its owner in it')
  stop.abort()
  assert.equal(await asking, 'stopped')

  browser.headless = false
  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), false, 'one on the screen is left for its owner to close')
  browser.headless = true

  assert.equal(await browser.closeIfIdle(0, nobodyAtWork), true, 'closed once nothing holds it')
})

test('a browser asked for while it closes opens again once it has closed', async () => {
  const browser = browserFor('idle-reopens')
  await browser.pageFor('chat', true)
  // A Chrome slow to close, as one with much to write down may be.
  const old = browser.context
  const close = old.close.bind(old)
  let closed = false
  old.close = async (...args) => {
    await new Promise((done) => setTimeout(done, 1500))
    await close(...args)
    closed = true
  }
  // Two Chromes cannot share a profile: the one asked for must wait for the one closing.
  const closing = browser.closeIfIdle(0, nobodyAtWork)
  const page = await browser.pageFor('chat', true)
  assert.equal(closed, true, 'the Chrome that was closing had gone before the new one was used')
  assert.notEqual(browser.context, old)
  assert.equal(await closing, true)
  assert.equal(page.isClosed(), false)
  assert.equal(await page.evaluate(() => 1 + 1), 2)
  assert.equal(browser.state().running, true)
})
