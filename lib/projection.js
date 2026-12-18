import {
  TREND_PROJECTION_BUCKETS,
  TREND_PROJECTION_MAX_HOURS,
  TREND_PROJECTION_MIN_BUCKETS,
  TREND_PROJECTION_MIN_SLOPE_PCT_PER_HOUR,
} from './constants.js'

const HOUR_MS = 60 * 60 * 1000

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function round1(value) {
  return finite(value) === null ? null : Math.round(value * 10) / 10
}

/**
 * Linear extrapolation from the most recent hourly buckets of trend.json.
 *
 * This is deliberately separate from `eta.js`: the ETA uses the live 10-minute
 * commit series, while this card answers "what does the trend bucket say" and
 * degrades honestly when the bucket data is too thin or flat. A trend bucket
 * holds n/sum/max/hist, so its mean is `sum / n` and the histogram already gave
 * us p50/p95 in `bucketView`.
 */
export function projectTrend({ buckets = [], thresholds = {}, now = Date.now() } = {}) {
  const list = (Array.isArray(buckets) ? buckets : [])
    .filter((bucket) => bucket !== null && typeof bucket === 'object' && finite(bucket.at) !== null)
    .sort((left, right) => left.at - right.at)
    .slice(-TREND_PROJECTION_BUCKETS)
  const criticalPct = finite(thresholds.criticalPct) ?? 90
  const warningPct = finite(thresholds.warningPct) ?? 80
  const usable = list.filter((bucket) => finite(bucket.n) !== null && bucket.n > 0 && finite(bucket.sum) !== null)
  if (usable.length < TREND_PROJECTION_MIN_BUCKETS) {
    return {
      available: false,
      reason: 'not-enough-data',
      message: '数据不足：需要更多趋势采样点',
      buckets: usable.length,
      points: usable.length,
      slopePctPerHour: null,
      minutesToCritical: null,
      targetPct: criticalPct,
    }
  }
  const points = usable.map((bucket) => ({ at: bucket.at, pct: bucket.sum / bucket.n }))
  const meanAt = points.reduce((sum, point) => sum + point.at, 0) / points.length
  const meanPct = points.reduce((sum, point) => sum + point.pct, 0) / points.length
  let numerator = 0
  let denominator = 0
  for (const point of points) {
    const dx = (point.at - meanAt) / HOUR_MS
    numerator += dx * (point.pct - meanPct)
    denominator += dx * dx
  }
  if (denominator <= 0) {
    return {
      available: false,
      reason: 'not-enough-data',
      message: '数据不足：采样时间跨度太小',
      buckets: points.length,
      points: points.length,
      slopePctPerHour: null,
      minutesToCritical: null,
      targetPct: criticalPct,
    }
  }
  const slope = numerator / denominator
  const last = points[points.length - 1]
  const base = {
    buckets: points.length,
    points: points.length,
    slopePctPerHour: round1(slope),
    latestPct: round1(last.pct),
    latestAt: last.at,
    targetPct: criticalPct,
    warningPct,
    spanMs: last.at - points[0].at,
  }
  if (slope <= TREND_PROJECTION_MIN_SLOPE_PCT_PER_HOUR) {
    return {
      ...base,
      available: false,
      reason: 'not-growing',
      message: '提交内存趋势平稳或正在回落，不给出外推',
      minutesToCritical: null,
    }
  }
  const hours = slope > 0 ? Math.max(0, criticalPct - last.pct) / slope : null
  if (hours === null || hours > TREND_PROJECTION_MAX_HOURS) {
    return {
      ...base,
      available: false,
      reason: 'beyond-horizon',
      message: '按当前趋势超过 24 小时才到危险线，不给出外推',
      minutesToCritical: null,
    }
  }
  return {
    ...base,
    available: true,
    reason: null,
    message: `预计 ${Math.round(hours * 60)} 分钟后进入 critical`,
    minutesToCritical: Math.max(0, Math.round(hours * 60)),
  }
}
