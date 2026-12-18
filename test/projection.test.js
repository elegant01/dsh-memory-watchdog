import test from 'node:test'
import assert from 'node:assert/strict'
import { projectTrend } from '../lib/projection.js'

const HOUR = 60 * 60 * 1000
const BASE = 1_700_000_000_000

function bucket(at, pct, n = 10) {
  return { at, n, sum: pct * n }
}

test('a sustained rise over hourly buckets projects minutes to critical', () => {
  const buckets = [bucket(BASE + 0 * HOUR, 50), bucket(BASE + 1 * HOUR, 60), bucket(BASE + 2 * HOUR, 70), bucket(BASE + 3 * HOUR, 80)]
  const result = projectTrend({ buckets, thresholds: { warningPct: 80, criticalPct: 90 } })
  assert.equal(result.available, true)
  assert.equal(result.reason, null)
  // 10 pct points per hour, 10 points to go -> one hour.
  assert.ok(Math.abs(result.slopePctPerHour - 10) <= 0.2, `slope ${result.slopePctPerHour}`)
  assert.ok(Math.abs(result.minutesToCritical - 60) <= 2, `minutes ${result.minutesToCritical}`)
  assert.equal(result.targetPct, 90)
})

test('too few buckets degrades to "not enough data"', () => {
  const result = projectTrend({ buckets: [bucket(BASE, 50), bucket(BASE + HOUR, 60)], thresholds: {} })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'not-enough-data')
  assert.equal(result.minutesToCritical, null)
  assert.equal(typeof result.message, 'string')
})

test('an empty series and a zero-span series both degrade honestly', () => {
  assert.equal(projectTrend({ buckets: [] }).available, false)
  assert.equal(projectTrend({ buckets: [] }).reason, 'not-enough-data')
  const sameTime = projectTrend({
    buckets: [bucket(BASE, 50), bucket(BASE, 60), bucket(BASE, 70)],
    thresholds: {},
  })
  assert.equal(sameTime.available, false)
  assert.equal(sameTime.reason, 'not-enough-data')
})

test('a flat or falling trend is reported as not growing, never a fake ETA', () => {
  const flat = projectTrend({ buckets: [bucket(BASE, 70), bucket(BASE + HOUR, 70), bucket(BASE + 2 * HOUR, 70)], thresholds: {} })
  assert.equal(flat.available, false)
  assert.equal(flat.reason, 'not-growing')
  assert.equal(flat.minutesToCritical, null)

  const falling = projectTrend({ buckets: [bucket(BASE, 80), bucket(BASE + HOUR, 70), bucket(BASE + 2 * HOUR, 60)], thresholds: {} })
  assert.equal(falling.available, false)
  assert.equal(falling.reason, 'not-growing')
})

test('a trend that needs more than a day is not extrapolated', () => {
  // 0.5 pct points per hour, 38 points to go -> 76 hours.
  const buckets = [bucket(BASE + 0 * HOUR, 40), bucket(BASE + 1 * HOUR, 40.5), bucket(BASE + 2 * HOUR, 41), bucket(BASE + 3 * HOUR, 41.5)]
  const result = projectTrend({ buckets, thresholds: { criticalPct: 90 } })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'beyond-horizon')
  assert.equal(result.minutesToCritical, null)
})

test('buckets older than the window are ignored and pct uses sum/n', () => {
  const buckets = []
  for (let index = 0; index < 20; index += 1) buckets.push(bucket(BASE + index * HOUR, 40 + index))
  const result = projectTrend({ buckets, thresholds: { criticalPct: 90 } })
  // Only the last TREND_PROJECTION_BUCKETS are used; slope stays near 1 pct/hour.
  assert.equal(result.points <= 8, true)
  assert.ok(result.slopePctPerHour > 0)
})
