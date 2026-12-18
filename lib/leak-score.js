import {
  LEAK_SCORE_GROWTH_MB_PER_HOUR,
  LEAK_SCORE_LIMIT,
  LEAK_SCORE_LOOP_BAD_MS,
  LEAK_SCORE_LOOP_GOOD_MS,
  LEAK_SCORE_WEIGHT_GROWTH,
  LEAK_SCORE_WEIGHT_LOOP,
  LEAK_SCORE_WEIGHT_RETENTION,
} from './constants.js'

const MIB = 1024 * 1024

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function clamp01(value) {
  if (finite(value) === null) return 0
  return Math.max(0, Math.min(1, value))
}

function round1(value) {
  return finite(value) === null ? null : Math.round(value * 10) / 10
}

/**
 * Per-plugin leak suspicion (0-100). Pure arithmetic over signals the watchdog
 * already collects: the package table (heap growth), the ledger (bytes kept
 * after GC), the host external-growth rate and the event-loop p99. No probe is
 * added and nothing is written here.
 *
 * The host-level signals (external rate, loop p99) are attributed to a plugin
 * proportionally to its share of the attributed heap, which is a hint, not a
 * proof; the output says so through `attributed` and the dominant signal.
 */
export function leakSuspectScores({
  plugins = [],
  ledger = [],
  heap = null,
  signals = null,
  loopBaselineMs = null,
  growthMbPerHour = LEAK_SCORE_GROWTH_MB_PER_HOUR,
  limit = LEAK_SCORE_LIMIT,
} = {}) {
  const pluginList = (Array.isArray(plugins) ? plugins : []).filter((entry) => entry !== null && typeof entry === 'object')
  if (pluginList.length === 0) {
    return { available: false, reason: 'not-enough-data', message: '数据不足：还没有插件内存采样', items: [] }
  }

  const ledgerByKey = new Map()
  for (const entry of Array.isArray(ledger) ? ledger : []) {
    if (entry !== null && typeof entry === 'object' && typeof entry.key === 'string') ledgerByKey.set(entry.key, entry)
  }

  const totalBytes = pluginList.reduce((sum, entry) => sum + Math.max(0, finite(entry.bytes) ?? 0), 0)
  const externalRate = finite(heap?.externalRateMbPerHour) ?? 0
  const p99 = finite(signals?.loop?.p99Ms)
  const baseline = finite(loopBaselineMs) ?? LEAK_SCORE_LOOP_GOOD_MS
  const loopWorse = p99 === null ? null : Math.max(0, p99 - baseline)
  const loopScore = clamp01((loopWorse - (LEAK_SCORE_LOOP_BAD_MS - LEAK_SCORE_LOOP_GOOD_MS) / 2) / ((LEAK_SCORE_LOOP_BAD_MS - LEAK_SCORE_LOOP_GOOD_MS) / 2))

  const items = pluginList.map((entry) => {
    const key = typeof entry.key === 'string' ? entry.key : ''
    const bytes = Math.max(0, finite(entry.bytes) ?? 0)
    const share = totalBytes > 0 ? bytes / totalBytes : 0
    const ledgerEntry = ledgerByKey.get(key) ?? null
    const peak = Math.max(0, finite(ledgerEntry?.peakBytes) ?? 0)
    const retained = Math.max(0, finite(ledgerEntry?.lastBytes) ?? finite(bytes))
    // "GC 后不回落比例": the closer the last reading is to the peak, the more
    // of the growth survived collection. Unknown peaks contribute no points.
    const retentionRatio = peak > 0 ? Math.min(1, retained / peak) : null
    const retentionScore = retentionRatio === null ? 0 : clamp01((retentionRatio - 0.5) / 0.5)

    const ownGrowthMb = (finite(entry.growthBytesPerHour) ?? 0) / MIB
    const attributedExternalMb = externalRate * share
    const growthMb = Math.max(ownGrowthMb, attributedExternalMb)
    const growthScore = clamp01(growthMb / Math.max(1, growthMbPerHour))

    const weighted = {
      retention: round1(LEAK_SCORE_WEIGHT_RETENTION * retentionScore),
      growth: round1(LEAK_SCORE_WEIGHT_GROWTH * growthScore),
      loop: round1(LEAK_SCORE_WEIGHT_LOOP * loopScore),
    }
    const score = Math.round(weighted.retention + weighted.growth + weighted.loop)
    const signalsPresent = []
    if (retentionRatio !== null) signalsPresent.push('retention')
    if (ownGrowthMb > 0 || attributedExternalMb > 0) signalsPresent.push('growth')
    if (p99 !== null) signalsPresent.push('loop')
    const dominant = Object.entries(weighted).sort((left, right) => right[1] - left[1])[0]
    const dominantSignal = dominant[1] === 0 ? null : dominant[0]
    return {
      key,
      name: entry.name ?? key,
      kind: entry.kind ?? null,
      score: signalsPresent.length === 0 ? null : Math.max(0, Math.min(100, score)),
      dominantSignal,
      components: weighted,
      evidence: {
        retentionRatio: round1(retentionRatio),
        growthBytesPerHour: finite(entry.growthBytesPerHour) ?? null,
        attributedExternalMbPerHour: round1(attributedExternalMb),
        loopP99Ms: p99,
        loopBaselineMs: finite(loopBaselineMs) ?? null,
        structureDelta: finite(entry.structureDelta) ?? null,
      },
      attributed: signalsPresent.includes('loop') || attributedExternalMb > 0,
      reason: signalsPresent.length === 0 ? '数据不足：暂无可用于评分的信号' : null,
    }
  })

  items.sort((left, right) => (right.score ?? -1) - (left.score ?? -1) || String(left.key).localeCompare(String(right.key)))
  const ready = items.filter((item) => item.score !== null)
  return {
    available: ready.length > 0,
    reason: ready.length === 0 ? 'not-enough-data' : null,
    message: ready.length === 0 ? '数据不足：暂无可用于评分的信号' : null,
    weights: {
      retention: LEAK_SCORE_WEIGHT_RETENTION,
      growth: LEAK_SCORE_WEIGHT_GROWTH,
      loop: LEAK_SCORE_WEIGHT_LOOP,
    },
    items: items.slice(0, Math.max(1, Math.round(limit))),
  }
}
