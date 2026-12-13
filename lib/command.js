import { formatBytes } from './util.js'

export const MEMORY_COMMAND_NAME = 'memory'
export const MEMORY_COMMAND_DESCRIPTION =
  'Show the DSH Memory Guard status: commit pressure, ETA to the critical line, the top programs and the first advice item.'

function finiteNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export function buildMemoryCommandText(status) {
  if (status === null || typeof status !== 'object' || status.ok !== true) {
    return 'DSH Memory Guard: status is not available yet.'
  }
  const pressure = status.pressure && typeof status.pressure === 'object' ? status.pressure : {}
  const state = typeof pressure.state === 'string' ? pressure.state : 'unknown'
  const pct = finiteNumber(pressure.pct)
  const used = finiteNumber(pressure.commitUsed)
  const limit = finiteNumber(pressure.commitLimit)
  const lines = []
  if (pct !== null && used !== null && limit !== null) {
    lines.push(
      `Commit: ${pct.toFixed(1)}% used, ${formatBytes(limit - used)} available (${formatBytes(used)} / ${formatBytes(limit)}) — ${state}`,
    )
  } else {
    lines.push(`Commit: no fresh sample yet — ${state}`)
  }
  const eta = status.eta && typeof status.eta === 'object' ? status.eta : null
  if (eta !== null && eta.available === true) {
    const minutes = finiteNumber(eta.etaMinutes)
    if (minutes !== null && minutes > 0) {
      lines.push(`ETA: about ${Math.max(1, Math.round(minutes))} min to the critical line`)
    }
  }
  const attribution = status.attribution && typeof status.attribution === 'object' ? status.attribution : null
  const groups = attribution && Array.isArray(attribution.groups) ? attribution.groups : []
  if (groups.length > 0) {
    const top = groups
      .slice(0, 3)
      .map((group) => {
        const name = group && typeof group.name === 'string' ? group.name : '?'
        const bytes = formatBytes(finiteNumber(group && group.bytes) ?? 0)
        const count = finiteNumber(group && group.count)
        return count !== null && count > 1 ? `${name} ${bytes} (${count} procs)` : `${name} ${bytes}`
      })
      .join(', ')
    lines.push(`Top programs: ${top}`)
  }
  const advice = status.advice && typeof status.advice === 'object' ? status.advice : null
  const items = advice && Array.isArray(advice.items) ? advice.items : []
  if (items.length > 0) {
    const first = items[0] && typeof items[0] === 'object' ? items[0] : {}
    const text = typeof first.text === 'string' && first.text.length > 0 ? first.text : String(first.key ?? '')
    const total = finiteNumber(advice.total) ?? items.length
    lines.push(`Advice: ${total} item(s); top: ${text}`)
  }
  return lines.join('\n')
}
