// What both apps' usage pages are built on (src/usage.ts): adding up what the server counted, the
// columns of the chart, and how numbers are worded. The server's side is tested in its own tests.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'

// The file is bundled as the apps bundle it, but without the store it fetches through: that one
// keeps a connection going, which nothing here needs and which would keep this test from ending.
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'openkumi-client-usage-'))
const noStore = {
  name: 'no-store',
  setup(bundling) {
    bundling.onResolve({ filter: /^\.\/store$/ }, () => ({ path: 'store', namespace: 'left-out' }))
    bundling.onLoad({ filter: /.*/, namespace: 'left-out' }, () => ({ contents: 'export const api = () => {}; export const useStore = () => {}; export class ApiError extends Error {}', loader: 'js' }))
  },
}
let usage
before(async () => {
  const bundle = path.join(out, 'usage.mjs')
  await build({ entryPoints: [path.join(import.meta.dirname, '../src/usage.ts')], bundle: true, platform: 'node', format: 'esm', outfile: bundle, logLevel: 'warning', plugins: [noStore] })
  usage = await import(bundle)
})
after(() => fs.rmSync(out, { recursive: true, force: true }))

const row = (at, provider, model, input, cached, output, cost, botId = 'kumi') => ({ at, botId, provider, model, input, cached, output, cost })
const ROWS = [
  row(0, 'codex', 'gpt-x', 1000, 400, 100, 0.5),
  row(1, 'codex', 'gpt-x', 3000, 0, 300, 1.5, 'scout'),
  row(1, 'claude-code', 'claude-x', 2000, 1000, 200, 4),
  row(1, 'local', 'qwen', 500, 0, 50, null),
  row(2, 'some-later-provider', 'm', 10, 0, 1, null),
]

test('what was used is added up, with what has no price counted apart from the cost', () => {
  const all = usage.total(ROWS)
  assert.deepEqual(all, { input: 6510, cached: 1400, output: 651, tokens: 7161, cost: 6, unpriced: 561 })
  // The most tokens first.
  const providers = usage.groupBy(ROWS, (r) => r.provider)
  assert.deepEqual(providers.map((g) => [g.key, g.tokens, g.cost, g.unpriced]), [['codex', 4400, 2, 0], ['claude-code', 2200, 4, 0], ['local', 550, 0, 550], ['some-later-provider', 11, 0, 11]])
  assert.deepEqual(usage.groupBy(ROWS, (r) => r.botId).map((g) => g.key), ['kumi', 'scout'])
  // A cost is a dash only when none of it has a price.
  assert.equal(usage.costOf(providers[0]), '$2.00')
  assert.equal(usage.costOf(providers[2]), '–')
  assert.equal(usage.costOf(usage.total([])), '$0.00')
})

test('the chart stacks each stretch of time by provider, always in the same order and the same colours', () => {
  const counted = { step: 'day', starts: ['2026-11-21', '2026-11-22', '2026-11-23'], rows: ROWS, since: 0, pricedAt: 0 }
  const byTokens = usage.columns(counted, 'tokens')
  // Codex below Claude Code below local models, whichever used the most; a provider without a colour of its own is "other", on top.
  assert.deepEqual(byTokens.series, ['codex', 'claude-code', 'local', 'other'])
  assert.deepEqual(byTokens.values, [[1100, 0, 0, 0], [3300, 2200, 550, 0], [0, 0, 0, 11]])
  assert.equal(byTokens.most, 6050)
  // By cost, what has no price is not in the chart at all.
  const byCost = usage.columns(counted, 'cost')
  assert.deepEqual(byCost.series, ['codex', 'claude-code'])
  assert.deepEqual(byCost.values, [[0.5, 0], [1.5, 4], [0, 0]])
  // A provider keeps its colour when others are filtered out, and each appearance has its own step of it.
  assert.equal(usage.colorOf('claude-code', 'light'), '#eb6834')
  assert.equal(usage.colorOf('claude-code', 'dark'), '#d95926')
  assert.notEqual(usage.colorOf('some-later-provider', 'light'), usage.colorOf('codex', 'light'))
  assert.equal(usage.colorOf('some-later-provider', 'dark'), usage.colorOf('other', 'dark'))
})

test('the lines of a chart are round numbers close above the tallest column', () => {
  assert.deepEqual(usage.scale(0), [0])
  assert.deepEqual(usage.scale(5_600_000), [0, 3_000_000, 6_000_000])
  assert.deepEqual(usage.scale(1_000_000), [0, 500_000, 1_000_000])
  assert.deepEqual(usage.scale(11), [0, 6, 12])
  assert.deepEqual(usage.scale(0.0071).map((n) => Number(n.toFixed(6))), [0, 0.004, 0.008])
  for (const most of [1, 7, 99, 101, 12_345, 987_654_321, 0.03]) {
    const top = usage.scale(most).at(-1)
    assert.ok(top >= most && top <= most * 1.6, `${top} is not close above ${most}`)
  }
})

test('numbers are worded short, and the same way everywhere', () => {
  assert.deepEqual([0, 950, 1000, 12_340, 99_960, 123_456, 999_499, 999_500, 4_100_000, 123_400_000, 999_600_000, 2_050_000_000].map(usage.tokens), ['0', '950', '1K', '12.3K', '100K', '123K', '999K', '1M', '4.1M', '123M', '1B', '2.05B'])
  assert.deepEqual([0, 0.004, 0.005, 0.42, 12.3, 999.994, 1204.4].map(usage.dollars), ['$0.00', '<$0.01', '$0.01', '$0.42', '$12.30', '$999.99', '$1,204'])
  assert.deepEqual([usage.lineLabel(3_000_000, 'tokens'), usage.lineLabel(0, 'cost'), usage.lineLabel(2.5, 'cost'), usage.lineLabel(40, 'cost')], ['3M', '$0', '$2.50', '$40'])
  assert.deepEqual([usage.share(0, 10), usage.share(1, 0), usage.share(1, 1000), usage.share(1, 3), usage.share(5, 5)], ['0%', '0%', '<1%', '33%', '100%'])
  // A day is a date on the server's calendar, shown as that date wherever the app is.
  assert.equal(usage.stretch('2026-11-23', 'day'), '23 Nov')
  assert.equal(usage.stretch('2026-11-23', 'day', true), 'Mon 23 Nov')
  // An hour begins on the hour of the server's clock, which is the half hour in some time zones: it is shown as it is here.
  const begins = new Date('2026-11-23T14:00:00.000Z')
  assert.equal(usage.stretch('2026-11-23T14:00:00.000Z', 'hour'), `${String(begins.getHours()).padStart(2, '0')}:${String(begins.getMinutes()).padStart(2, '0')}`)
  assert.match(usage.stretch('2026-11-23T14:00:00.000Z', 'hour', true), /^(Mon|Tue) \d\d:\d\d$/)
  assert.equal(usage.modelLabel('default'), 'Default model')
  assert.equal(usage.providerName('claude-code', []), 'Claude Code')
  assert.equal(usage.providerName('claude-code', [{ id: 'claude-code', name: 'Claude Code (work)' }]), 'Claude Code (work)')
  assert.equal(usage.botName('gone', []), 'gone (deleted)')
  assert.deepEqual([79, 80, 94.9, 95, 100].map(usage.pressure), ['fine', 'high', 'high', 'full', 'full'])
  assert.equal(usage.startsOver(null), '')
  assert.match(usage.startsOver(Date.now() + 3 * 60 * 60_000), /^Starts over (today|tomorrow) \d\d:\d\d$/)
})

test('why something has no cost is said for what applies', () => {
  assert.equal(usage.unpricedNote([ROWS[0]], 1), '')
  assert.match(usage.unpricedNote([ROWS[0], ROWS[3]], 1), /run on your computer/)
  assert.match(usage.unpricedNote(ROWS, null), /could not be fetched/)
  assert.match(usage.unpricedNote(ROWS, 1), /price list does not have them/)
})

const CHART_PROVIDERS = ['codex', 'claude-code', 'grok', 'local', 'openai-compatible', 'antigravity', 'opencode']

test('OpenCode has its own series, colour and name, while unknown providers remain Other', () => {
  const rows = CHART_PROVIDERS.map((provider, i) => row(0, provider, 'm', i + 1, 0, 0, 1))
  rows.push(row(0, 'future-provider', 'm', 100, 0, 0, null))
  rows.push(row(1, 'opencode', 'm', 50, 0, 0, 1))
  const counted = { step: 'day', starts: ['2026-11-21', '2026-11-22'], rows, since: 0, pricedAt: 0 }

  const byTokens = usage.columns(counted, 'tokens')
  // OpenCode is stacked after the providers that came before it; an unknown provider is still "other" on top.
  assert.deepEqual(byTokens.series, [...CHART_PROVIDERS, 'other'])
  assert.deepEqual(byTokens.values, [[1, 2, 3, 4, 5, 6, 7, 100], [0, 0, 0, 0, 0, 0, 50, 0]])
  assert.equal(byTokens.most, 128)
  // By cost, unpriced "other" drops out and OpenCode keeps its place and colour.
  const byCost = usage.columns(counted, 'cost')
  assert.deepEqual(byCost.series, CHART_PROVIDERS)
  assert.deepEqual(byCost.values, [[1, 1, 1, 1, 1, 1, 1], [0, 0, 0, 0, 0, 0, 1]])
  for (const mode of ['light', 'dark']) {
    assert.notEqual(usage.colorOf('opencode', mode), usage.colorOf('other', mode))
    assert.equal(usage.colorOf('future-provider', mode), usage.colorOf('other', mode))
  }
  assert.equal(usage.providerName('opencode', []), 'OpenCode')
  assert.equal(usage.providerName('opencode', [{ id: 'opencode', name: 'OpenCode (work)' }]), 'OpenCode (work)')
  assert.equal(usage.providerName('future-provider', []), 'future-provider')
})

test('usage colours keep every earlier provider and pass adjacent colour-blind and card-contrast checks', () => {
  const expected = {
    light: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008a17', '#6250d6'],
    dark: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0aac23', '#9085e9'],
  }
  const cards = { light: '#ffffff', dark: '#19191c' }
  for (const mode of ['light', 'dark']) {
    const colors = CHART_PROVIDERS.map((provider) => usage.colorOf(provider, mode))
    assert.deepEqual(colors, expected[mode], `${mode} colours, including every existing one, are unchanged`)
    assert.equal(new Set(colors).size, colors.length, `${mode} colours are distinct`)
    colors.forEach((color, i) => {
      assert.ok(contrast(color, cards[mode]) >= 2, `${mode} ${CHART_PROVIDERS[i]} ${color} is visible on the card colour`)
      if (i === colors.length - 1) return
      const next = colors[i + 1]
      assert.ok(deltaE2000(toLab(hex(color)), toLab(hex(next))) >= 20, `${mode} ${CHART_PROVIDERS[i]} and ${CHART_PROVIDERS[i + 1]} differ in normal vision`)
      for (const [name, matrix] of Object.entries(SIMULATIONS)) {
        const a = toLab(simulate(hex(color), matrix))
        const b = toLab(simulate(hex(next), matrix))
        assert.ok(deltaE2000(a, b) >= 8, `${mode} ${CHART_PROVIDERS[i]} and ${CHART_PROVIDERS[i + 1]} stay distinct with ${name}`)
      }
    })
  }
})

// ---- colour checks: CIEDE2000, WCAG contrast and Machado et al. (2009) severity-1.0 colour-blindness matrices
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
function toLab(rgb) {
  const [r, g, b] = rgb.map(linear)
  const xyz = [r * 0.4124564 + g * 0.3575761 + b * 0.1804375, r * 0.2126729 + g * 0.7151522 + b * 0.072175, r * 0.0193339 + g * 0.119192 + b * 0.9503041]
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const [fx, fy, fz] = [f(xyz[0] / 0.95047), f(xyz[1]), f(xyz[2] / 1.08883)]
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}
function deltaE2000([l1, a1, b1], [l2, a2, b2]) {
  const c1 = Math.hypot(a1, b1)
  const c2 = Math.hypot(a2, b2)
  const cb = (c1 + c2) / 2
  const g = 0.5 * (1 - Math.sqrt(cb ** 7 / (cb ** 7 + 25 ** 7)))
  const ap1 = a1 * (1 + g)
  const ap2 = a2 * (1 + g)
  const cp1 = Math.hypot(ap1, b1)
  const cp2 = Math.hypot(ap2, b2)
  const hp = (b, a) => (Math.atan2(b, a) + 2 * Math.PI) % (2 * Math.PI)
  const h1 = hp(b1, ap1)
  const h2 = hp(b2, ap2)
  const dl = l2 - l1
  const dc = cp2 - cp1
  let dh = h2 - h1
  if (cp1 * cp2 === 0) dh = 0
  else if (Math.abs(dh) > Math.PI) dh -= 2 * Math.PI * Math.sign(dh)
  const dhv = 2 * Math.sqrt(cp1 * cp2) * Math.sin(dh / 2)
  const lb = (l1 + l2) / 2
  const cpb = (cp1 + cp2) / 2
  let hb = h1 + h2
  if (cp1 * cp2 === 0) hb = h1 + h2
  else if (Math.abs(h1 - h2) > Math.PI) hb = (h1 + h2 + (h1 + h2 < 2 * Math.PI ? 2 * Math.PI : -2 * Math.PI)) / 2
  else hb = (h1 + h2) / 2
  const t = 1 - 0.17 * Math.cos(hb - Math.PI / 6) + 0.24 * Math.cos(2 * hb) + 0.32 * Math.cos(3 * hb + Math.PI / 30) - 0.2 * Math.cos(4 * hb - (63 * Math.PI) / 180)
  const dtheta = ((30 * Math.PI) / 180) * Math.exp(-(((hb - (275 * Math.PI) / 180) / ((25 * Math.PI) / 180)) ** 2))
  const rc = 2 * Math.sqrt(cpb ** 7 / (cpb ** 7 + 25 ** 7))
  const sl = 1 + (0.015 * (lb - 50) ** 2) / Math.sqrt(20 + (lb - 50) ** 2)
  const sc = 1 + 0.045 * cpb
  const sh = 1 + 0.015 * cpb * t
  const rt = -Math.sin(2 * dtheta) * rc
  return Math.sqrt((dl / sl) ** 2 + (dc / sc) ** 2 + (dhv / sh) ** 2 + rt * (dc / sc) * (dhv / sh))
}
const SIMULATIONS = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
}
function simulate(rgb, matrix) {
  const [r, g, b] = rgb.map(linear)
  return matrix.map((row) => {
    const value = Math.min(1, Math.max(0, row[0] * r + row[1] * g + row[2] * b))
    return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055
  })
}
function contrast(a, b) {
  const luminance = (color) => {
    const [r, g, b] = color.map(linear)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [la, lb] = [luminance(hex(a)), luminance(hex(b))]
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
