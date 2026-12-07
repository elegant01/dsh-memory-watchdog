import test from 'node:test'
import assert from 'node:assert/strict'
import { trackGroups } from '../lib/group-watch.js'
import { resolveThresholds } from '../lib/thresholds.js'

const GIB = 1024 ** 3
const MIB = 1024 * 1024
const thresholds = resolveThresholds({})

function attribution(at, groups, top = []) {
  return { ok: true, at, groups, top }
}

test('a program whose processes add up crosses the threshold even when no pid does', () => {
  const first = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [
      { name: 'chrome.exe', count: 32, bytes: 3 * GIB, dsh: false },
    ]),
    thresholds,
  })
  assert.equal(first.alerts.length, 0)
  assert.equal(first.tracked['chrome.exe'].baseBytes, 3 * GIB)

  const second = trackGroups({
    tracked: first.tracked,
    attribution: attribution(1_700_000_000_000 + 6 * 60 * 1000, [
      { name: 'chrome.exe', count: 32, bytes: 3 * GIB + 800 * MIB, dsh: false },
    ]),
    thresholds,
  })
  assert.equal(second.alerts.length, 1)
  assert.equal(second.alerts[0].name, 'chrome.exe')
  assert.equal(second.alerts[0].count, 32)
  assert.equal(second.alerts[0].growthBytes, 800 * MIB)
  assert.equal(second.tracked['chrome.exe'].baseBytes, 3 * GIB + 800 * MIB)
})

test('a single-process program is left to the per-pid watch', () => {
  const first = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [{ name: 'Code.exe', count: 1, bytes: 2 * GIB }]),
    thresholds,
  })
  const second = trackGroups({
    tracked: first.tracked,
    attribution: attribution(1_700_000_000_000 + 6 * 60 * 1000, [{ name: 'Code.exe', count: 1, bytes: 4 * GIB }]),
    thresholds,
  })
  assert.equal(first.tracked['code.exe'], undefined)
  assert.equal(second.alerts.length, 0)
})

test('small groups are ignored until they reach the tracking floor', () => {
  const result = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [{ name: 'tiny.exe', count: 4, bytes: 256 * MIB }]),
    thresholds,
  })
  assert.equal(result.tracked['tiny.exe'], undefined)
})

test('shrinking or a fresh baseline restarts the window instead of alerting', () => {
  const first = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [{ name: 'chrome.exe', count: 4, bytes: 3 * GIB }]),
    thresholds,
  })
  const shrunk = trackGroups({
    tracked: first.tracked,
    attribution: attribution(1_700_000_000_000 + 6 * 60 * 1000, [{ name: 'chrome.exe', count: 4, bytes: 2 * GIB }]),
    thresholds,
  })
  assert.equal(shrunk.alerts.length, 0)
  assert.equal(shrunk.tracked['chrome.exe'].baseBytes, 2 * GIB)
  const grew = trackGroups({
    tracked: shrunk.tracked,
    attribution: attribution(1_700_000_000_000 + 12 * 60 * 1000, [{ name: 'chrome.exe', count: 4, bytes: 2 * GIB + 700 * MIB }]),
    thresholds,
  })
  assert.equal(grew.alerts.length, 1)
})

test('the window has to elapse before a growth verdict', () => {
  const first = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [{ name: 'chrome.exe', count: 4, bytes: 3 * GIB }]),
    thresholds,
  })
  const early = trackGroups({
    tracked: first.tracked,
    attribution: attribution(1_700_000_000_000 + 60 * 1000, [{ name: 'chrome.exe', count: 4, bytes: 4 * GIB }]),
    thresholds,
  })
  assert.equal(early.alerts.length, 0)
})

test('a failed attribution sample leaves the tracked baseline untouched', () => {
  const first = trackGroups({
    tracked: {},
    attribution: attribution(1_700_000_000_000, [{ name: 'chrome.exe', count: 4, bytes: 3 * GIB }]),
    thresholds,
  })
  const failed = trackGroups({ tracked: first.tracked, attribution: { ok: false }, thresholds })
  assert.deepEqual(failed.tracked, {})
  assert.equal(failed.alerts.length, 0)
})
