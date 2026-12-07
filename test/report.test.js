import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIncidentReport, reportAvailability } from '../lib/report.js'

const GIB = 1024 ** 3
const MIB = 1024 * 1024

function status(overrides = {}) {
  return {
    ok: true,
    plugin: { name: 'dsh-memory-watchdog', version: '0.13.0', startedAt: 1, hostPid: 4242, hostRss: 512 * MIB },
    platform: { platform: 'win32', arch: 'x64', supported: true },
    pressure: { state: 'critical', commitUsed: 42 * GIB, commitLimit: 44 * GIB, pct: 95.5, availableCommit: 2 * GIB, sampleAgeMs: 4000 },
    eta: { available: true, etaMs: 0, etaMinutes: 0, targetPct: 95, rateBytesPerHour: 3 * GIB },
    config: { thresholds: { warningPct: 80, criticalPct: 90, confirmSamples: 3 } },
    backoff: { enabled: true, active: true },
    unattributed: {
      available: true,
      processBytes: 25 * GIB,
      processPct: 59.5,
      remainderBytes: 17 * GIB,
      remainderPct: 40.5,
      kernelPagedBytes: 9 * GIB,
      kernelNonpagedBytes: 2 * GIB,
      kernelTotalBytes: 11 * GIB,
      systemCacheBytes: 2 * GIB,
      accessible: 80,
      processCount: 100,
      slackBytes: 2 * GIB,
      verdict: 'kernel',
    },
    minidumps: {
      available: true,
      reason: null,
      dir: 'C:\\Users\\someone\\AppData\\Local\\Crashpad\\reports',
      total: 1,
      dumps: [
        {
          ok: true,
          path: 'C:\\Users\\someone\\AppData\\Local\\Crashpad\\reports\\abcd.dmp',
          bytes: 6 * MIB,
          modifiedAt: 10,
          crashAt: 9,
          exception: { threadId: 3, code: '0xc0000017', address: '0x0', label: 'STATUS_NO_MEMORY' },
          modules: { total: 42, top: [{ name: 'node.exe', size: 64 * MIB }], truncated: false },
          memory: { entries: 3, total: 3, committedBytes: 2 * GIB, reservedBytes: 4 * GIB, truncated: false },
        },
      ],
    },
    crashes: {
      ok: true,
      days: 7,
      crashCount: 2,
      eventCount: 1,
      faultCount: 0,
      items: [
        { at: 8, code: 'crash.renderer-oom', module: 'node.exe', oom: { oomClass: 'oom-system' }, trail: { samples: [{ pct: 97, heapUsed: 2 * GIB }] } },
      ],
    },
    incidents: [
      {
        at: 7,
        from: 'warning',
        to: 'critical',
        pct: 93.2,
        used: 41 * GIB,
        limit: 44 * GIB,
        attributionState: 'fresh',
        attribution: { sharePct: 60, dshBytes: 25 * GIB, groups: [{ name: 'chrome.exe', count: 32, bytes: 12 * GIB }] },
      },
    ],
    attribution: {
      ok: true,
      at: 6,
      ageMs: 30000,
      dshCount: 6,
      dshBytes: 25 * GIB,
      sharePct: 59.5,
      groups: [{ name: 'chrome.exe', count: 32, bytes: 12 * GIB }],
    },
    advice: {
      items: [{ key: 'pressure-critical', severity: 'critical', kind: 'advice', value: {} }],
      total: 1,
      truncated: false,
    },
    ...overrides,
  }
}

test('without dumps or crash records the report is withheld with a reason', () => {
  const result = buildIncidentReport(status({ minidumps: { available: false, reason: 'not-scanned', dumps: [] }, crashes: { ok: false, error: 'not-sampled-yet', items: [] } }))
  assert.equal(result.ok, false)
  assert.equal(result.code, 'not-scanned')
})

test('a parsed dump is enough to build the report', () => {
  const result = buildIncidentReport(status(), { now: () => 1_700_000_000_000 })
  assert.equal(result.ok, true)
  assert.match(result.filename, /^dsh-memory-watchdog-incident-.*\.md$/)
  for (const heading of ['# DSH 内存守护事故报告', '## 压力快照', '## 无主内存', '## Crashpad 转储', '## Windows 崩溃记录', '## 事故现场', '## 当前进程归因', '## 建议']) {
    assert.ok(result.text.includes(heading), heading)
  }
  assert.match(result.text, /STATUS_NO_MEMORY/)
  assert.match(result.text, /node\.exe 64\.0 MiB/)
  assert.match(result.text, /chrome\.exe ×32 12\.00 GiB/)
  assert.match(result.text, /内核池覆盖了剩余部分的大头/)
  assert.ok(result.bytes > 500)
})

test('crash records alone still produce a report when Crashpad is not available', () => {
  const result = buildIncidentReport(
    status({ minidumps: { available: false, reason: 'not-found', dumps: [] } }),
    { now: () => 1_700_000_000_000 },
  )
  assert.equal(result.ok, true)
  assert.match(result.text, /当前 DSH 没有开启崩溃转储/)
  assert.match(result.text, /oom-system/)
})

test('availability prefers dumps and otherwise falls back to the crash record', () => {
  const withDump = reportAvailability(status())
  assert.deepEqual(withDump, { available: true, reason: null, source: 'minidump', dumps: 1, crashes: 2 })
  const historyOnly = reportAvailability(status({ minidumps: { available: false, reason: 'no-dumps', dumps: [] } }))
  assert.equal(historyOnly.available, true)
  assert.equal(historyOnly.source, 'crash-history')
  const neither = reportAvailability(status({ minidumps: { available: false, reason: 'no-dumps', dumps: [] }, crashes: { ok: true, crashCount: 0, items: [] } }))
  assert.equal(neither.available, false)
  assert.equal(neither.reason, 'no-dumps')
})
