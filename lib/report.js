import { PLUGIN_NAME, PLUGIN_VERSION } from './constants.js'

/**
 * The incident report is the human-readable half of the diagnostics bundle.
 * It is composed from the status snapshot only — no probe runs here — and every
 * missing section says so instead of disappearing, because a report with a gap
 * is easier to trust than one that silently omits the bad news.
 */

const MIB = 1024 * 1024
const GIB = 1024 * MIB

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

function fmtBytes(value) {
  const bytes = finite(value)
  if (bytes === null) return '—'
  if (bytes >= GIB) return `${(bytes / GIB).toFixed(2)} GiB`
  if (bytes >= MIB) return `${(bytes / MIB).toFixed(1)} MiB`
  return `${bytes} B`
}

function fmtPct(value) {
  const number = finite(value)
  return number === null ? '—' : `${number.toFixed(1)}%`
}

function fmtTime(value) {
  const at = finite(value)
  if (at === null) return '—'
  return new Date(at).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
}

function fmtDuration(ms) {
  const value = finite(ms)
  if (value === null) return '—'
  const minutes = Math.round(value / 60000)
  if (minutes < 1) return '<1 min'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

function codeOr(value, fallback) {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

export function reportAvailability(status) {
  const dumps = Array.isArray(status?.minidumps?.dumps)
    ? status.minidumps.dumps.filter((dump) => dump !== null && typeof dump === 'object' && dump.ok === true)
    : []
  const crashes = status?.crashes ?? null
  const crashCount = finite(crashes?.crashCount) ?? 0
  if (dumps.length > 0) {
    return { available: true, reason: null, source: 'minidump', dumps: dumps.length, crashes: crashCount }
  }
  if (crashes?.ok === true && crashCount > 0) {
    return { available: true, reason: null, source: 'crash-history', dumps: 0, crashes: crashCount }
  }
  const minidumps = status?.minidumps ?? null
  let reason = 'no-crash-data'
  if (minidumps === null || minidumps.reason === 'not-scanned') reason = 'not-scanned'
  else if (minidumps.available === false) reason = codeOr(minidumps.reason, 'crashpad-unavailable')
  else if (Array.isArray(minidumps.dumps) && minidumps.dumps.length === 0) reason = 'no-dumps'
  else if (crashes?.ok === false) reason = 'crash-history-unavailable'
  return { available: false, reason, source: null, dumps: 0, crashes: crashCount }
}

function metaSection(status, at) {
  const plugin = status?.plugin ?? {}
  const platform = status?.platform ?? {}
  return [
    '# DSH 内存守护事故报告',
    '',
    `- 生成时间：${fmtTime(at)}`,
    `- 插件：${codeOr(plugin.name, PLUGIN_NAME)} ${codeOr(plugin.version, PLUGIN_VERSION)}`,
    `- 平台：${codeOr(platform.platform, '?')} ${codeOr(platform.arch, '?')}（监控${platform.supported === true ? '可用' : '不可用'}）`,
    `- Host PID：${plugin.hostPid ?? '—'}，RSS：${fmtBytes(plugin.hostRss)}`,
    `- 开始运行：${fmtTime(plugin.startedAt)}`,
    '',
    '> 本报告只使用只读探针已采集的数据，不包含堆内存内容；需要原始明细时再下载诊断包（JSON）。',
    '',
  ]
}

function pressureSection(status) {
  const pressure = status?.pressure ?? {}
  const eta = status?.eta ?? null
  const thresholds = status?.config?.thresholds ?? {}
  const lines = ['## 压力快照', '']
  lines.push(`- 状态：${codeOr(pressure.state, 'unknown')}，已提交 ${fmtBytes(pressure.commitUsed)} / ${fmtBytes(pressure.commitLimit)}（${fmtPct(pressure.pct)}）`)
  lines.push(`- 可用提交：${fmtBytes(pressure.availableCommit)}；样本年龄：${fmtDuration(pressure.sampleAgeMs)}${pressure.stale === true ? '（已过期）' : ''}`)
  lines.push(`- 阈值：预警 ${fmtPct(thresholds.warningPct)}，危险 ${fmtPct(thresholds.criticalPct)}，确认 ${thresholds.confirmSamples ?? '—'} 个样本`)
  if (eta !== null && typeof eta === 'object' && eta.available === true) {
    lines.push(
      eta.etaMs === 0
        ? `- 预计到危险线：已经到达（目标 ${fmtPct(eta.targetPct)}）`
        : `- 预计到危险线：约 ${fmtDuration(eta.etaMs)} 后（目标 ${fmtPct(eta.targetPct)}，当前增速 ${fmtBytes(eta.rateBytesPerHour)}/小时）`,
    )
  } else {
    lines.push(`- 预计到危险线：暂无（${eta?.reason ?? 'no-data'}）`)
  }
  const backoff = status?.backoff ?? {}
  if (backoff.enabled === true) lines.push(`- 压力退让：${backoff.active === true ? '已暂停堆采样' : '待机'}`)
  lines.push('')
  return lines
}

const VERDICT_TEXT = {
  processes: '进程合计基本能解释提交，其余在正常误差内。',
  kernel: '内核池覆盖了剩余部分的大头，多半来自驱动或内核分配。',
  cache: '系统缓存占比较大，剩余部分可能主要是文件缓存。',
  other: '剩余部分不在可读进程里：可能是驱动、共享页文件段，或无权读取的进程。',
}

function unattributedSection(status) {
  const item = status?.unattributed ?? null
  const lines = ['## 无主内存', '']
  if (item === null || typeof item !== 'object' || item.available !== true) {
    lines.push(`- 暂无可用数据（${item?.reason ?? 'unavailable'}）。`)
    lines.push('')
    return lines
  }
  lines.push(`- 进程合计：${fmtBytes(item.processBytes)}（占提交 ${fmtPct(item.processPct)}，可读进程 ${item.accessible ?? '—'} / ${item.processCount ?? '—'}）`)
  lines.push(`- 其余未归到进程：${fmtBytes(item.remainderBytes)}（${fmtPct(item.remainderPct)}）`)
  lines.push(
    `- 内核分页池：${fmtBytes(item.kernelPagedBytes)}；非分页池：${fmtBytes(item.kernelNonpagedBytes)}；系统缓存：${fmtBytes(item.systemCacheBytes)}`,
  )
  lines.push(`- 判断：${VERDICT_TEXT[item.verdict] ?? VERDICT_TEXT.other}`)
  lines.push(`- 误差线：${fmtBytes(item.slackBytes)}（提交的 5% 与 512 MiB 取较大值）`)
  lines.push('')
  return lines
}

function dumpSection(status) {
  const minidumps = status?.minidumps ?? null
  const lines = ['## Crashpad 转储', '']
  if (minidumps === null || typeof minidumps !== 'object') {
    lines.push('- 还没有解析过 Crashpad 目录。')
    lines.push('')
    return lines
  }
  if (minidumps.available !== true) {
    lines.push(`- 不可用：${codeOr(minidumps.reason, 'unknown')}（${minidumps.reason === 'not-found' ? '当前 DSH 没有开启崩溃转储' : '目录存在但没有可读转储'}）`)
    lines.push('')
    return lines
  }
  const dumps = Array.isArray(minidumps.dumps) ? minidumps.dumps : []
  lines.push(`- 目录：${codeOr(minidumps.dir, '—')}`)
  lines.push(`- 文件数：${minidumps.total ?? dumps.length}，展示最近 ${dumps.length} 份`)
  let index = 0
  for (const dump of dumps) {
    index += 1
    if (dump === null || typeof dump !== 'object' || dump.ok !== true) {
      lines.push(`- 转储 ${index}：无法解析（${dump?.error ?? 'unknown'}）`)
      continue
    }
    lines.push('')
    lines.push(`### 转储 ${index}`)
    lines.push('')
    lines.push(`- 文件：${codeOr(dump.path?.split(/[\\/]/).pop(), 'unknown')}，${fmtBytes(dump.bytes)}，修改于 ${fmtTime(dump.modifiedAt)}`)
    lines.push(`- 崩溃时间（转储头）：${fmtTime(dump.crashAt)}`)
    const exception = dump.exception ?? null
    if (exception !== null && typeof exception === 'object') {
      lines.push(
        `- 异常：${codeOr(exception.label, codeOr(exception.code, '—'))}，代码 ${codeOr(exception.code, '—')}，地址 ${exception.address ?? '—'}，线程 ${exception.threadId ?? '—'}`,
      )
    }
    const modules = dump.modules ?? null
    if (modules !== null && typeof modules === 'object') {
      const top = (Array.isArray(modules.top) ? modules.top : [])
        .slice(0, 5)
        .map((entry) => `${codeOr(entry.name, 'unknown')} ${fmtBytes(entry.size)}`)
        .join('、')
      lines.push(`- 模块：共 ${modules.total ?? 0} 个${modules.truncated === true ? '（已截断）' : ''}${top.length > 0 ? `；最大的：${top}` : ''}`)
    }
    const memory = dump.memory ?? null
    if (memory !== null && typeof memory === 'object') {
      lines.push(
        `- 内存区间：${memory.entries ?? 0} 个，已提交 ${fmtBytes(memory.committedBytes)}，保留 ${fmtBytes(memory.reservedBytes)}${memory.truncated === true ? '（已截断）' : ''}`,
      )
    }
  }
  lines.push('')
  return lines
}

function crashSection(status) {
  const crashes = status?.crashes ?? null
  const lines = ['## Windows 崩溃记录', '']
  if (crashes === null || typeof crashes !== 'object' || crashes.ok !== true) {
    lines.push(`- 不可用：${crashes?.error ?? 'not collected'}`)
    lines.push('')
    return lines
  }
  lines.push(`- 最近 ${crashes.days ?? '—'} 天：DSH 崩溃 ${crashes.crashCount ?? 0} 次，系统内存事件 ${crashes.eventCount ?? 0} 次，应用故障 ${crashes.faultCount ?? 0} 次`)
  const items = Array.isArray(crashes.items) ? crashes.items.slice(0, 10) : []
  if (items.length === 0) {
    lines.push('- 没有可列出的崩溃条目。')
  }
  for (const item of items) {
    if (item === null || typeof item !== 'object') continue
    const oom = item.oom?.oomClass ? `，OOM 归类 ${item.oom.oomClass}` : ''
    lines.push(`- ${fmtTime(item.at)} · ${codeOr(item.code, 'unknown')}${item.module ? ` · 模块 ${item.module}` : ''}${oom}`)
    const trail = item.trail ?? null
    if (trail !== null && typeof trail === 'object' && Array.isArray(trail.samples) && trail.samples.length > 0) {
      const last = trail.samples[trail.samples.length - 1] ?? {}
      lines.push(`  - 崩溃前黑匣子：${trail.samples.length} 个点，最后一点提交 ${fmtPct(last.pct)}，堆 ${fmtBytes(last.heapUsed)}`)
    }
  }
  lines.push('')
  return lines
}

function incidentSection(status) {
  const incidents = Array.isArray(status?.incidents) ? status.incidents.slice(-5).reverse() : []
  const lines = ['## 事故现场（最近 5 次进入预警/危险）', '']
  if (incidents.length === 0) {
    lines.push('- 没有记录。')
    lines.push('')
    return lines
  }
  for (const incident of incidents) {
    lines.push(`- ${fmtTime(incident.at)}：${codeOr(incident.from, '?')} → ${codeOr(incident.to, '?')}，${fmtPct(incident.pct)}（${fmtBytes(incident.used)} / ${fmtBytes(incident.limit)}）`)
    const attribution = incident.attribution ?? null
    if (attribution === null || typeof attribution !== 'object') {
      lines.push(`  - 当时没有可用归因（${codeOr(incident.attributionState, 'missing')}）`)
      continue
    }
    const groups = Array.isArray(attribution.groups) ? attribution.groups.slice(0, 5) : []
    if (groups.length > 0) {
      lines.push(
        `  - 当时 Top：${groups.map((group) => `${codeOr(group.name, 'unknown')} ×${group.count ?? '?'} ${fmtBytes(group.bytes)}`).join('；')}`,
      )
    }
    lines.push(`  - DSH 占比 ${fmtPct(attribution.sharePct)}（${fmtBytes(attribution.dshBytes)}）`)
  }
  lines.push('')
  return lines
}

function attributionSection(status) {
  const attribution = status?.attribution ?? null
  const lines = ['## 当前进程归因', '']
  if (attribution === null || typeof attribution !== 'object' || attribution.ok !== true) {
    lines.push(`- 不可用：${attribution?.error ?? 'not collected'}`)
    lines.push('')
    return lines
  }
  lines.push(`- DSH 进程树：${attribution.dshCount ?? '—'} 个进程，${fmtBytes(attribution.dshBytes)}，占提交 ${fmtPct(attribution.sharePct)}`)
  const groups = Array.isArray(attribution.groups) ? attribution.groups.slice(0, 8) : []
  if (groups.length > 0) {
    lines.push(`- Top 程序：${groups.map((group) => `${group.name} ×${group.count ?? '?'} ${fmtBytes(group.bytes)}`).join('；')}`)
  }
  lines.push(`- 采样时间：${fmtTime(attribution.at)}（${fmtDuration(attribution.ageMs)} 前）`)
  lines.push('')
  return lines
}

function adviceSection(status) {
  const advice = status?.advice ?? null
  const items = Array.isArray(advice?.items) ? advice.items : []
  const lines = ['## 建议', '']
  if (items.length === 0) {
    lines.push('- 目前没有需要处理的问题。')
    lines.push('')
    return lines
  }
  for (const item of items) {
    const value = item?.value && typeof item.value === 'object' ? JSON.stringify(item.value) : ''
    lines.push(`- [${codeOr(item?.severity, 'info')}/${codeOr(item?.kind, 'advice')}] ${codeOr(item?.key, 'unknown')}${value ? ` ${value}` : ''}`)
  }
  if (advice?.truncated === true) lines.push(`- 另有 ${advice.total - items.length} 条未列出。`)
  lines.push('')
  return lines
}

export function buildIncidentReport(status, { now = Date.now } = {}) {
  const availability = reportAvailability(status)
  if (availability.available !== true) {
    return { ok: false, code: availability.reason, error: `no incident data: ${availability.reason}` }
  }
  const at = typeof now === 'function' ? now() : now
  const lines = [
    ...metaSection(status, at),
    ...pressureSection(status),
    ...unattributedSection(status),
    ...dumpSection(status),
    ...crashSection(status),
    ...incidentSection(status),
    ...attributionSection(status),
    ...adviceSection(status),
  ]
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n')
  const stamp = new Date(at).toISOString().replace(/[:.]/g, '-').slice(0, 19)
  return {
    ok: true,
    at,
    source: availability.source,
    filename: `${PLUGIN_NAME}-incident-${stamp}.md`,
    text,
    bytes: Buffer.byteLength(text, 'utf8'),
    counts: { dumps: availability.dumps, crashes: availability.crashes },
  }
}
