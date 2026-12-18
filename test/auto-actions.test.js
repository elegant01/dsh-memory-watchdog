import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { evaluateGentleResult, hotReloadSkipReason, createActionStats } from '../lib/auto-actions.js'
import { makeTempDir } from './helpers.js'

const GIB = 1024 ** 3

test('a drop below the warning line ends remediation, otherwise it escalates', () => {
  const limit = 100 * GIB
  const recovered = evaluateGentleResult({ beforeCommitBytes: 95 * GIB, afterCommitBytes: 70 * GIB, commitLimitBytes: limit, warningPct: 80 })
  assert.equal(recovered.recovered, true)
  assert.equal(recovered.escalate, false)
  assert.ok(recovered.dropBytes > 0)

  const stillHot = evaluateGentleResult({ beforeCommitBytes: 95 * GIB, afterCommitBytes: 90 * GIB, commitLimitBytes: limit, warningPct: 80 })
  assert.equal(stillHot.recovered, false)
  assert.equal(stillHot.escalate, true)
  assert.equal(stillHot.dropPct !== null, true)
})

test('missing values never throw and never claim recovery', () => {
  const result = evaluateGentleResult({})
  assert.equal(result.recovered, false)
  assert.equal(result.escalate, true)
  assert.equal(result.dropPct, null)
})

test('hot-reload skip reasons name why a plugin cannot be reloaded', () => {
  assert.equal(hotReloadSkipReason({ supported: true }), null)
  assert.equal(typeof hotReloadSkipReason(null), 'string')
  assert.match(hotReloadSkipReason({ supported: false, reason: 'native addon' }), /native addon/)
  assert.match(hotReloadSkipReason({ application: 'restart-required' }), /热重载/)
})

test('action statistics accumulate counts, average drop and escalation totals', async () => {
  const dir = await makeTempDir()
  try {
    let clock = 1_000
    const stats = createActionStats({ dir: dir.dir, now: () => clock })
    stats.record({ type: 'gentle-gc', beforeCommitBytes: 90, afterCommitBytes: 70, dropPct: 20, escalated: false })
    clock += 1_000
    stats.record({ type: 'hot-reload', plugin: 'a', beforeCommitBytes: 92, afterCommitBytes: 82, dropPct: 10, escalated: true })
    const status = stats.status()
    assert.equal(status.available, true)
    assert.equal(status.count, 2)
    assert.equal(status.escalations, 1)
    assert.equal(status.averageDropPct, 15)
    // Newest record is first.
    assert.equal(status.records[0].type, 'hot-reload')

    await stats.flush()
    const stored = JSON.parse(await readFile(stats.file, 'utf8'))
    assert.equal(stored.records.length, 2)
  } finally {
    await dir.cleanup()
  }
})

test('statistics reload from disk on a fresh instance', async () => {
  const dir = await makeTempDir()
  try {
    const first = createActionStats({ dir: dir.dir, now: () => 5_000 })
    first.record({ type: 'gentle-gc', dropPct: 12, escalated: false })
    await first.flush()

    const second = createActionStats({ dir: dir.dir, now: () => 9_000 })
    await second.load()
    const status = second.status()
    assert.equal(status.count, 1)
    assert.equal(status.averageDropPct, 12)
  } finally {
    await dir.cleanup()
  }
})
