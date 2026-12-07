import {
  ATTRIBUTION_MIN_TRACK_BYTES,
  GROUP_WATCH_MIN_MEMBERS,
  RESIDENT_NOTICE_MS,
  RESIDENT_WINDOW_MS,
} from './constants.js'

export const GROUP_WATCH_DEFAULTS = {
  minBytes: ATTRIBUTION_MIN_TRACK_BYTES,
  windowMs: RESIDENT_WINDOW_MS,
  noticeMs: RESIDENT_NOTICE_MS,
  minMembers: GROUP_WATCH_MIN_MEMBERS,
}

function nameKey(name) {
  return typeof name === 'string' ? name.trim().toLowerCase() : ''
}

/**
 * Track growth by program name across all of its processes. One Electron app
 * can add a gigabyte while every individual pid stays below the per-process
 * floor, so the aggregate is the only place that shows up. Groups with a single
 * member are skipped: the per-pid resident watch already covers those, and
 * announcing both would be the same alarm twice.
 */
export function trackGroups({ tracked = {}, attribution, thresholds = {}, minMembers = GROUP_WATCH_MIN_MEMBERS } = {}) {
  const empty = { tracked: {}, alerts: [] }
  if (attribution === null || typeof attribution !== 'object' || attribution.ok !== true) return empty
  const groups = Array.isArray(attribution.groups) ? attribution.groups : []
  if (groups.length === 0) return empty
  const at = Number(attribution.at)
  if (!Number.isFinite(at)) return empty
  const minBytes = Number(thresholds.residentMinBytes ?? GROUP_WATCH_DEFAULTS.minBytes)
  const growBytes = Number(thresholds.residentGrowBytes ?? 0)
  const windowMs = Number(thresholds.residentWindowMs ?? GROUP_WATCH_DEFAULTS.windowMs)
  const memberFloor = Number.isFinite(minMembers) ? minMembers : GROUP_WATCH_DEFAULTS.minMembers
  const next = {}
  const alerts = []
  for (const row of groups) {
    const name = typeof row?.name === 'string' && row.name.length > 0 ? row.name : null
    const key = nameKey(name)
    const bytes = Number(row?.bytes)
    const count = Number(row?.count)
    if (key.length === 0 || !Number.isFinite(bytes) || bytes < minBytes) continue
    if (!Number.isFinite(count) || count < memberFloor) continue
    const previous = tracked[key]
    if (!previous) {
      next[key] = { name, count, baseAt: at, baseBytes: bytes }
      continue
    }
    if (bytes < previous.baseBytes) {
      next[key] = { name, count, baseAt: at, baseBytes: bytes }
      continue
    }
    const spanMs = at - previous.baseAt
    const growthBytes = bytes - previous.baseBytes
    if (growBytes > 0 && spanMs >= windowMs && growthBytes >= growBytes) {
      alerts.push({ name, count, dsh: row.dsh === true, bytes, growthBytes, spanMs, at })
      next[key] = { name, count, baseAt: at, baseBytes: bytes }
      continue
    }
    next[key] = { ...previous, name, count }
  }
  return { tracked: next, alerts }
}
