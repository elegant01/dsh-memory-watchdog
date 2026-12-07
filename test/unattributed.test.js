import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeUnattributed } from '../lib/unattributed.js'

const GIB = 1024 ** 3
const MIB = 1024 * 1024

function attribution(overrides = {}) {
  return {
    ok: true,
    systemCommitUsed: 40 * GIB,
    processCommitBytes: 30 * GIB,
    accessible: 80,
    processCount: 100,
    kernelPagedBytes: 2 * GIB,
    kernelNonpagedBytes: 1 * GIB,
    kernelTotalBytes: 3 * GIB,
    systemCacheBytes: 1 * GIB,
    ...overrides,
  }
}

test('a remainder inside the error line is explained by processes', () => {
  const result = summarizeUnattributed({ attribution: attribution({ systemCommitUsed: 20 * GIB, processCommitBytes: 19.8 * GIB }) })
  assert.equal(result.available, true)
  assert.equal(result.verdict, 'processes')
  assert.ok(Math.abs(result.remainderBytes - 0.2 * GIB) < MIB)
  assert.equal(result.remainderPct, 1)
})

test('a large kernel pool is named as the likely source', () => {
  const result = summarizeUnattributed({
    attribution: attribution({ processCommitBytes: 25 * GIB, kernelPagedBytes: 7 * GIB, kernelNonpagedBytes: 3 * GIB, kernelTotalBytes: 10 * GIB }),
  })
  assert.equal(result.remainderBytes, 15 * GIB)
  assert.equal(result.verdict, 'kernel')
  assert.equal(result.kernelTotalBytes, 10 * GIB)
})

test('a large system cache is named when the kernel pool does not cover the remainder', () => {
  const result = summarizeUnattributed({
    attribution: attribution({ processCommitBytes: 25 * GIB, kernelPagedBytes: 1 * GIB, kernelNonpagedBytes: 1 * GIB, kernelTotalBytes: 2 * GIB, systemCacheBytes: 12 * GIB }),
  })
  assert.equal(result.verdict, 'cache')
})

test('neither pool nor cache covering the remainder stays "other" instead of guessing', () => {
  const result = summarizeUnattributed({
    attribution: attribution({ processCommitBytes: 30 * GIB, kernelPagedBytes: 512 * MIB, kernelNonpagedBytes: 512 * MIB, kernelTotalBytes: 1 * GIB, systemCacheBytes: 1 * GIB }),
  })
  assert.equal(result.verdict, 'other')
})

test('kernel figures fall back to the system probe when the attribution probe omits them', () => {
  const result = summarizeUnattributed({
    attribution: attribution({ kernelPagedBytes: null, kernelNonpagedBytes: null, kernelTotalBytes: null, systemCacheBytes: null }),
    system: { commitUsed: 40 * GIB, kernelPaged: 6 * GIB, kernelNonpaged: 4 * GIB, systemCache: 2 * GIB },
  })
  assert.equal(result.kernelPagedBytes, 6 * GIB)
  assert.equal(result.kernelNonpagedBytes, 4 * GIB)
  assert.equal(result.kernelTotalBytes, 10 * GIB)
  assert.equal(result.verdict, 'kernel')
})

test('without a process sum the summary is unavailable rather than a zero', () => {
  const result = summarizeUnattributed({ attribution: { ok: false }, system: { commitUsed: 40 * GIB } })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'no-process-sum')
  assert.equal(result.processBytes, null)
})

test('without commit data at all the summary is unavailable', () => {
  const result = summarizeUnattributed({})
  assert.equal(result.available, false)
  assert.equal(result.reason, 'no-commit-data')
})
