import { join } from 'node:path'
import {
  ACTION_STATS_FILE,
  ACTION_STATS_LIMIT,
  GENTLE_GC_WAIT_MS,
} from './constants.js'
import { capText, readJsonFile, safeErrorMessage, writeJsonAtomic } from './util.js'

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function pctToBytes(pct, totalBytes) {
  return totalBytes * (finite(pct) ?? 0) / 100
}

/**
 * Decides what the graded chain should do after a gentle action (forced GC +
 * cache cleanup) and a settle wait of two sample periods. Comparison happens
 * against the warning threshold in absolute bytes, which is what the runtime
 * already uses elsewhere for its gate.
 */
export function evaluateGentleResult({
  beforeCommitBytes = 0,
  afterCommitBytes = 0,
  commitLimitBytes = 0,
  warningPct = 80,
} = {}) {
  const warningBytes = pctToBytes(warningPct, commitLimitBytes)
  const dropped = finite(beforeCommitBytes) !== null && finite(afterCommitBytes) !== null
    ? finite(beforeCommitBytes) - finite(afterCommitBytes)
    : 0
  // A missing measurement must never be read as "recovered": with no commit
  // limit or no fresh reading we cannot prove the pressure dropped, so we keep
  // the safe default of escalating to the restart handoff.
  const recovered =
    finite(afterCommitBytes) !== null &&
    finite(commitLimitBytes) !== null &&
    commitLimitBytes > 0 &&
    finite(warningBytes) !== null &&
    afterCommitBytes <= warningBytes
  return {
    recovered,
    escalate: !recovered,
    warningBytes,
    beforeCommitBytes: finite(beforeCommitBytes),
    afterCommitBytes: finite(afterCommitBytes),
    dropBytes: Math.round(dropped),
    dropPct: commitLimitBytes > 0 ? Math.round((dropped / commitLimitBytes) * 1000) / 10 : null,
  }
}

/** Human-readable skip reason for a plugin that cannot be hot-reloaded. */
export function hotReloadSkipReason(capability) {
  if (capability === null || capability === undefined) return '插件模型未注入热重载能力'
  if (capability.supported === false || capability.result === 'restart-required' || capability.application === 'restart-required') {
    const reason = capability.reason ?? capability.restartReason ?? capability.skipReason
    return reason ? `插件不支持热重载：${capText(String(reason), 120)}` : '插件不支持热重载'
  }
  if (capability.supported === false) return '插件不支持热重载'
  return null
}

/**
 * Append-only record for the "自动处置统计" panel. Each record captures the
 * before/after commit, the action type, whether it escalated to a restart,
 * interrupted sessions and the resume result. Bad disk writes only surface as
 * `lastError`; they never throw to the caller.
 */
export function createActionStats({ dir, now = Date.now, limit = ACTION_STATS_LIMIT }) {
  const file = join(dir, ACTION_STATS_FILE)
  let records = []
  let loaded = false
  let lastError = null
  let writeQueue = Promise.resolve()

  async function ensureLoaded() {
    if (loaded) return
    loaded = true
    const saved = await readJsonFile(file)
    if (saved.ok && saved.value !== null && typeof saved.value === 'object' && Array.isArray(saved.value.records)) {
      records = saved.value.records
        .filter((entry) => entry !== null && typeof entry === 'object')
        .slice(-limit)
    }
  }

  function record(input, at = now()) {
    const entry = {
      at: finite(input?.at) ?? at,
      type: capText(String(input?.type ?? 'unknown'), 40),
      plugin: input?.plugin ? capText(String(input.plugin), 80) : null,
      beforeCommitBytes: finite(input?.beforeCommitBytes),
      afterCommitBytes: finite(input?.afterCommitBytes),
      dropBytes: finite(input?.dropBytes),
      dropPct: finite(input?.dropPct),
      escalated: input?.escalated === true,
      interruptedSessions: finite(input?.interruptedSessions),
      resumeResult: input?.resumeResult ? capText(String(input.resumeResult), 80) : null,
      detail: input?.detail ? capText(String(input.detail), 300) : null,
    }
    records.push(entry)
    if (records.length > limit) records.splice(0, records.length - limit)
    writeQueue = writeQueue
      .then(async () => {
        await ensureLoaded()
        await writeJsonAtomic(file, { version: 1, updatedAt: at, records })
      })
      .catch((error) => {
        lastError = safeErrorMessage(error)
      })
    return entry
  }

  function status() {
    const completed = records.filter((entry) => finite(entry.dropPct) !== null)
    const drops = completed.map((entry) => finite(entry.dropPct)).filter((value) => value !== null)
    const totalDrop = drops.reduce((sum, value) => sum + value, 0)
    const escalations = records.filter((entry) => entry.escalated === true).length
    return {
      available: records.length > 0,
      reason: records.length === 0 ? 'no-actions' : null,
      count: records.length,
      escalations,
      gentleCount: records.filter((entry) => entry.type === 'gentle-gc' || entry.type === 'hot-reload').length,
      averageDropPct: drops.length > 0 ? Math.round((totalDrop / drops.length) * 10) / 10 : null,
      lastAt: records.at(-1)?.at ?? null,
      lastError,
      records: records.slice(-limit).reverse(),
    }
  }

  return { file, load: ensureLoaded, flush: () => writeQueue, record, status, get records() { return records } }
}

export const GENTLE_SETTLE_MS = GENTLE_GC_WAIT_MS
