import {
  ETA_MAX_HORIZON_MS,
  ETA_MIN_POINTS,
  ETA_MIN_RATE_MB_PER_HOUR,
  ETA_MIN_SPAN_MS,
  ETA_SERIES_POINTS,
  ETA_WINDOW_MS,
} from './constants.js'

const MIB = 1024 * 1024

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function round1(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 10) / 10 : null
}

/**
 * The earliest commit percentage at which either critical clause can hold.
 * Clause A needs both `pct >= criticalPct` and `available <= criticalAvailBytes`;
 * clause B fires on `pct >= criticalAbsPct` alone. Whichever comes first wins.
 */
export function criticalTargetBytes(thresholds, commitLimit) {
  const limit = finite(commitLimit)
  if (limit === null || limit <= 0) return null
  const criticalPct = finite(thresholds?.criticalPct) ?? 90
  const criticalAbsPct = finite(thresholds?.criticalAbsPct) ?? 95
  const availBytes = finite(thresholds?.criticalAvailBytes) ?? 0
  const availPct = Math.max(0, (1 - availBytes / limit) * 100)
  const pct = Math.min(100, Math.min(criticalAbsPct, Math.max(criticalPct, availPct)))
  return { pct, bytes: (pct / 100) * limit }
}

export function recordEtaPoint(series, sample, at = Date.now()) {
  const list = Array.isArray(series) ? series : []
  const used = finite(sample?.commitUsed)
  const limit = finite(sample?.commitLimit)
  if (used === null || used < 0 || limit === null || limit <= 0) return list
  const pointAt = finite(sample?.ts) ?? at
  if (finite(pointAt) === null) return list
  const next = list.concat({ at: pointAt, used })
  const cutoff = pointAt - ETA_WINDOW_MS * 2
  const trimmed = next.filter((point) => point !== null && typeof point === 'object' && point.at >= cutoff)
  return trimmed.length > ETA_SERIES_POINTS ? trimmed.slice(trimmed.length - ETA_SERIES_POINTS) : trimmed
}

function slopeBytesPerMs(points) {
  const count = points.length
  const meanAt = points.reduce((sum, point) => sum + point.at, 0) / count
  const meanUsed = points.reduce((sum, point) => sum + point.used, 0) / count
  let numerator = 0
  let denominator = 0
  for (const point of points) {
    const dx = point.at - meanAt
    numerator += dx * (point.used - meanUsed)
    denominator += dx * dx
  }
  if (denominator <= 0) return null
  return numerator / denominator
}

function result({ available, reason = null, etaMs = null, rateBytesPerHour = null, points = 0, spanMs = 0, target = null, used = null }) {
  const rateMbPerHour = rateBytesPerHour === null ? null : round1(rateBytesPerHour / MIB)
  return {
    available,
    reason,
    etaMs,
    etaMinutes: etaMs === null ? null : Math.max(0, Math.round(etaMs / 60000)),
    rateBytesPerHour,
    rateMbPerHour,
    points,
    spanMs,
    targetPct: target === null ? null : round1(target.pct),
    targetBytes: target === null ? null : Math.round(target.bytes),
    commitUsed: used,
  }
}

/**
 * Project when the commit charge reaches the critical line at the current
 * short-term rate. A flat or shrinking series has no ETA; neither does a climb
 * slower than the noise floor or a projection beyond the 24-hour horizon.
 */
export function estimateEta({ series, thresholds, now = Date.now(), sample = null } = {}) {
  const limit = finite(sample?.commitLimit)
  const used = finite(sample?.commitUsed)
  const target = criticalTargetBytes(thresholds, limit)
  if (limit === null || limit <= 0 || used === null || target === null) {
    return result({ available: false, reason: 'no-data' })
  }
  const list = Array.isArray(series) ? series : []
  const cutoff = now - ETA_WINDOW_MS
  const points = list.filter(
    (point) => point !== null && typeof point === 'object' && finite(point.at) !== null && finite(point.used) !== null && point.at >= cutoff && point.at <= now,
  )
  const spanMs = points.length >= 2 ? points[points.length - 1].at - points[0].at : 0
  if (points.length < ETA_MIN_POINTS || spanMs < ETA_MIN_SPAN_MS) {
    return result({ available: false, reason: 'not-enough-data', points: points.length, spanMs, target, used })
  }
  const slope = slopeBytesPerMs(points)
  if (slope === null) return result({ available: false, reason: 'not-enough-data', points: points.length, spanMs, target, used })
  const rateBytesPerHour = slope * 60 * 60 * 1000
  const base = { points: points.length, spanMs, target, used }
  if (rateBytesPerHour < ETA_MIN_RATE_MB_PER_HOUR * MIB) {
    return result({ available: false, reason: 'not-growing', rateBytesPerHour, ...base })
  }
  if (used >= target.bytes) {
    return result({ available: true, etaMs: 0, rateBytesPerHour, ...base })
  }
  const etaMs = (target.bytes - used) / slope
  if (etaMs > ETA_MAX_HORIZON_MS) {
    return result({ available: false, reason: 'beyond-horizon', etaMs, rateBytesPerHour, ...base })
  }
  return result({ available: true, etaMs, rateBytesPerHour, ...base })
}
