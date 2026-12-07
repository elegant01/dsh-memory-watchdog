import {
  UNATTRIBUTED_CACHE_MIN_BYTES,
  UNATTRIBUTED_CACHE_SHARE,
  UNATTRIBUTED_KERNEL_SHARE,
  UNATTRIBUTED_SLACK_BYTES,
  UNATTRIBUTED_SLACK_PCT,
} from './constants.js'

/**
 * Explains the part of commit charge that no process owns.
 *
 * The probe sums `PrivateUsage` for every process it could open. Windows commit
 * also contains kernel paged/nonpaged pool, pagefile-backed sections shared by
 * several processes, and processes the probe was not allowed to open; all three
 * land in the remainder. The verdict below is deliberately a named bucket, not
 * a claim of guilt: a large paged pool points at a driver, a large system cache
 * points at file caching, and "other" is still an honest answer.
 */
function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

function share(part, total) {
  return part !== null && total !== null && total > 0 ? Math.round((part / total) * 1000) / 10 : null
}

export function summarizeUnattributed({ attribution = null, system = null } = {}) {
  const probe = attribution !== null && typeof attribution === 'object' && attribution.ok === true ? attribution : null
  const processBytes = finite(probe?.processCommitBytes)
  const commitUsed = finite(probe?.systemCommitUsed) ?? finite(system?.commitUsed)
  if (commitUsed === null) {
    return { available: false, reason: 'no-commit-data', commitUsed: null, processBytes }
  }
  if (processBytes === null) {
    return { available: false, reason: 'no-process-sum', commitUsed, processBytes: null }
  }
  const kernelPagedBytes = finite(probe?.kernelPagedBytes) ?? finite(system?.kernelPaged)
  const kernelNonpagedBytes = finite(probe?.kernelNonpagedBytes) ?? finite(system?.kernelNonpaged)
  const kernelTotalBytes =
    finite(probe?.kernelTotalBytes) ??
    finite(system?.kernelTotal) ??
    (kernelPagedBytes !== null || kernelNonpagedBytes !== null
      ? (kernelPagedBytes ?? 0) + (kernelNonpagedBytes ?? 0)
      : null)
  const systemCacheBytes = finite(probe?.systemCacheBytes) ?? finite(system?.systemCache)
  const remainderBytes = Math.max(0, commitUsed - processBytes)
  const slackBytes = Math.max(UNATTRIBUTED_SLACK_BYTES, Math.round(commitUsed * UNATTRIBUTED_SLACK_PCT))

  let verdict = 'other'
  if (remainderBytes <= slackBytes) {
    verdict = 'processes'
  } else if (kernelTotalBytes !== null && kernelTotalBytes >= remainderBytes * UNATTRIBUTED_KERNEL_SHARE) {
    verdict = 'kernel'
  } else if (
    systemCacheBytes !== null &&
    systemCacheBytes >= UNATTRIBUTED_CACHE_MIN_BYTES &&
    systemCacheBytes >= remainderBytes * UNATTRIBUTED_CACHE_SHARE
  ) {
    verdict = 'cache'
  }

  return {
    available: true,
    reason: null,
    commitUsed,
    processBytes,
    remainderBytes,
    remainderPct: share(remainderBytes, commitUsed),
    processPct: share(processBytes, commitUsed),
    kernelPagedBytes,
    kernelNonpagedBytes,
    kernelTotalBytes,
    systemCacheBytes,
    accessible: finite(probe?.accessible),
    processCount: finite(probe?.processCount),
    slackBytes,
    verdict,
  }
}
