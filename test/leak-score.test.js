import test from 'node:test'
import assert from 'node:assert/strict'
import { leakSuspectScores } from '../lib/leak-score.js'

const MIB = 1024 * 1024

test('no plugin samples degrades to an unavailable, empty ranking', () => {
  const result = leakSuspectScores({ plugins: [] })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'not-enough-data')
  assert.deepEqual(result.items, [])
  assert.equal(typeof result.message, 'string')
})

test('retention after GC is the dominant signal when nothing else is present', () => {
  const result = leakSuspectScores({
    plugins: [
      { key: 'a', name: 'Alpha', bytes: 100 * MIB },
      { key: 'b', name: 'Beta', bytes: 50 * MIB },
    ],
    ledger: [{ key: 'a', peakBytes: 100 * MIB, lastBytes: 100 * MIB }],
  })
  assert.equal(result.available, true)
  const alpha = result.items.find((item) => item.key === 'a')
  assert.equal(alpha.dominantSignal, 'retention')
  assert.ok(alpha.score >= 1 && alpha.score <= 100)
  // Beta has no signal at all, so its score is explicitly null rather than 0.
  const beta = result.items.find((item) => item.key === 'b')
  assert.equal(beta.score, null)
  assert.equal(beta.reason !== null, true)
})

test('a bad loop p99 adds a loop signal to every plugin', () => {
  const result = leakSuspectScores({
    plugins: [{ key: 'a', name: 'Alpha', bytes: 10 * MIB }],
    signals: { loop: { p99Ms: 500 } },
    loopBaselineMs: 50,
  })
  const alpha = result.items[0]
  assert.equal(alpha.score !== null, true)
  assert.ok(alpha.components.loop > 0)
  assert.equal(alpha.evidence.loopP99Ms, 500)
})

test('external growth is attributed by heap share and can dominate', () => {
  const result = leakSuspectScores({
    plugins: [
      { key: 'a', name: 'Alpha', bytes: 100 * MIB },
      { key: 'b', name: 'Beta', bytes: 100 * MIB },
    ],
    heap: { externalRateMbPerHour: 64 },
  })
  const alpha = result.items.find((item) => item.key === 'a')
  assert.equal(alpha.dominantSignal, 'growth')
  assert.ok(alpha.components.growth >= alpha.components.retention)
  // Half the external rate is attributed to each half-share plugin.
  assert.ok(Math.abs(alpha.evidence.attributedExternalMbPerHour - 32) <= 1)
})

test('items are sorted by score descending and the scores stay bounded', () => {
  const result = leakSuspectScores({
    plugins: [
      { key: 'a', name: 'Alpha', bytes: 100 * MIB, growthBytesPerHour: 100 * MIB },
      { key: 'b', name: 'Beta', bytes: 100 * MIB },
    ],
    ledger: [
      { key: 'a', peakBytes: 100 * MIB, lastBytes: 100 * MIB },
      { key: 'b', peakBytes: 100 * MIB, lastBytes: 50 * MIB },
    ],
    signals: { loop: { p99Ms: 900 } },
    loopBaselineMs: 50,
  })
  const scores = result.items.map((item) => item.score ?? -1)
  for (let index = 1; index < scores.length; index += 1) {
    assert.ok(scores[index - 1] >= scores[index], 'sorted descending')
  }
  for (const item of result.items) {
    if (item.score !== null) assert.ok(item.score >= 0 && item.score <= 100, `bounded ${item.score}`)
  }
  assert.equal(result.items[0].key, 'a')
})
