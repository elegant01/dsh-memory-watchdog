import test from 'node:test'
import assert from 'node:assert/strict'
import { criticalTargetBytes, estimateEta, recordEtaPoint } from '../lib/eta.js'
import { resolveThresholds } from '../lib/thresholds.js'

const GIB = 1024 ** 3
const MIB = 1024 * 1024
const LIMIT = 100 * GIB
const START = 1_700_000_000_000
const thresholds = resolveThresholds({})

function series({ from, stepMib, points = 60, stepMs = 5000 }) {
  const list = []
  for (let index = 0; index < points; index += 1) {
    list.push({ at: START + index * stepMs, used: from + index * stepMib * MIB })
  }
  return list
}

function idealUsed(seriesInput) {
  return seriesInput[seriesInput.length - 1].used
}

function atEnd(seriesInput) {
  return seriesInput[seriesInput.length - 1].at
}

test('a sustained climb projects minutes to the critical line', () => {
  const points = series({ from: 70 * GIB, stepMib: 10 })
  const used = idealUsed(points)
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: used, commitLimit: LIMIT },
  })
  assert.equal(eta.available, true)
  assert.equal(eta.targetPct, 95)
  assert.ok(Math.abs(eta.rateMbPerHour - 7200) <= 1, `rate ${eta.rateMbPerHour}`)
  // 24.4 GiB to go at roughly 7.0 GiB/h.
  assert.ok(Math.abs(eta.etaMinutes - 208) <= 2, `eta ${eta.etaMinutes}`)
})

test('a flat commit charge has no ETA', () => {
  const points = series({ from: 70 * GIB, stepMib: 0 })
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: idealUsed(points), commitLimit: LIMIT },
  })
  assert.equal(eta.available, false)
  assert.equal(eta.reason, 'not-growing')
})

test('too short a window is not projected', () => {
  const points = series({ from: 70 * GIB, stepMib: 10, points: 4 })
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: idealUsed(points), commitLimit: LIMIT },
  })
  assert.equal(eta.available, false)
  assert.equal(eta.reason, 'not-enough-data')
})

test('a climb near the line reports a short ETA', () => {
  const points = series({ from: 93 * GIB, stepMib: 10 })
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: idealUsed(points), commitLimit: LIMIT },
  })
  assert.equal(eta.available, true)
  assert.ok(eta.etaMinutes >= 11 && eta.etaMinutes <= 14, `eta ${eta.etaMinutes}`)
})

test('a projection beyond a day is withheld', () => {
  const points = series({ from: 70 * GIB, stepMib: 1, points: 60 })
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: idealUsed(points), commitLimit: LIMIT },
  })
  assert.equal(eta.available, false)
  assert.equal(eta.reason, 'beyond-horizon')
  assert.ok(eta.rateMbPerHour > 0)
})

test('reaching the critical line reports zero minutes left', () => {
  const points = series({ from: 95 * GIB, stepMib: 10 })
  const eta = estimateEta({
    series: points,
    thresholds,
    now: atEnd(points),
    sample: { commitUsed: idealUsed(points), commitLimit: LIMIT },
  })
  assert.equal(eta.available, true)
  assert.equal(eta.etaMs, 0)
  assert.equal(eta.etaMinutes, 0)
})

test('the earliest critical clause decides the target percentage', () => {
  const small = criticalTargetBytes(thresholds, 16 * GIB)
  assert.equal(Math.round(small.pct), 90)
  const large = criticalTargetBytes(thresholds, 150 * GIB)
  assert.equal(Math.round(large.pct), 95)
  assert.equal(criticalTargetBytes(thresholds, 0), null)
})

test('recording trims old points and ignores invalid samples', () => {
  let list = []
  for (let index = 0; index < 400; index += 1) {
    list = recordEtaPoint(list, { ts: START + index * 5000, commitUsed: 1 * GIB, commitLimit: LIMIT }, START + index * 5000)
  }
  assert.ok(list.length <= 240)
  const last = list[list.length - 1].at
  assert.ok(list.every((point) => last - point.at <= 20 * 60 * 1000))
  const before = list.length
  list = recordEtaPoint(list, { ts: START, commitUsed: NaN, commitLimit: LIMIT }, START)
  assert.equal(list.length, before)
})
