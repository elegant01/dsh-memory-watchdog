window.__ModuleLoader__.load({
  id: "dsh-memory-watchdog",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const react = require("react");
    const h = react.createElement;
    const { useEffect, useRef, useState } = react;

    const STATUS_PATH = "/api/memory-watchdog.status";
    const CANCEL_PATH = "/api/memory-watchdog.cancel";
    const EVENTS_PATH = "/api/memory-watchdog.events";
    const RESUME_PATH = "/api/memory-watchdog.resume";
    const PLUGINS_PATH = "/api/memory-watchdog.plugins";
    const PLUGINS_SAMPLE_PATH = "/api/memory-watchdog.plugins-sample";
    const PLUGINS_EXPORT_PATH = "/api/memory-watchdog.plugins-export";
    const SNAPSHOT_PATH = "/api/memory-watchdog.snapshot";
    const SNAPSHOT_DIFF_PATH = "/api/memory-watchdog.snapshot-diff";
    const BUNDLE_PATH = "/api/memory-watchdog.bundle";
    const REPORT_PATH = "/api/memory-watchdog.report";
    const RENDERER_PATH = "/api/memory-watchdog.renderer";
    const MINIDUMP_PATH = "/api/memory-watchdog.minidump";
    const KILL_PATH = "/api/memory-watchdog.kill";
    const ORPHANS_PATH = "/api/memory-watchdog.orphans";
    const ORPHAN_KILL_PATH = "/api/memory-watchdog.orphans-kill";
    const PRE_RESTART_PATH = "/api/memory-watchdog.pre-restart";
    const PRE_RESTART_FILE_PATH = "/api/memory-watchdog.pre-restart-file";
    const RENDERER_SAMPLES_PATH = "/api/memory-watchdog.renderer-samples";
    const POLL_MS = 2000;
    const GITHUB_URL = "https://github.com/elegant01/dsh-memory-watchdog";

    const zh = {
      title: "DSH 内存守护",
      subtitle: "监控 Windows 提交内存；自动重启默认关闭。",
      activityTitle: "内存守护",
      panelLine: "内存 {pct} · 可用 {available}",
      panelWarning: "内存预警 {pct} · 可用 {available}",
      panelCritical: "内存危险 {pct} · 可用 {available}",
      panelEta: " · 约 {minutes} 分钟后到危险线",
      panelUnknown: "内存状态未知",
      panelDrawerTitle: "提交内存归因",
      panelDrawerEmpty: "暂无归因数据",
      panelDrawerGroup: "{name} · {bytes}",
      panelDrawerGroupCount: "{name} · {bytes}（{count} 个进程）",
      panelDrawerAdvice: "首要建议：{text}",
      generalRowTitle: "内存守护",
      generalRowMeta: "自动重启：{restart} · 崩溃续接：{resume}",
      settingsNav: "内存守护",
      settingsIntro: "提交内存监控、泄漏嫌疑评分、自动处置与重启前诊断包。",
      tabOverview: "概览",
      tabMemory: "内存",
      tabDiagnostics: "诊断",
      tabInsights: "洞察",
      openPanel: "打开内存守护面板",
      openPanelHint: "打开插件页查看完整内存守护面板",
      openPanelFallback: "未找到插件页，请从左侧「插件」菜单手动进入 dsh-memory-watchdog。",
      toggleOn: "开",
      toggleOff: "关",
      version: "版本 {version}",
      githubLabel: "GitHub",
      githubHint: "在 GitHub 上查看源码、反馈问题或点 Star",
      loading: "正在读取状态…",
      offline: "无法连接插件 Host：{message}。监控可能已中断，或 DSH Desktop 正在重启。",
      unsupported: "当前环境不支持自动重启；内存监控与预警仍会运行：{reason}",
      pressureTitle: "系统内存",
      used: "已提交",
      limit: "提交上限",
      pct: "使用率",
      available: "可用提交",
      physical: "物理内存",
      hostRss: "Host RSS",
      sampleAge: "样本年龄",
      stale: "样本已过期，压力状态不可用",
      etaLabel: "预计到危险线",
      etaLine: "按当前增速约 {duration}后到达危险线（危险线 {pct}）",
      etaPill: "约 {duration}后到危险线",
      etaSoon: "即将到达危险线",
      etaToast: "，按当前增速约 {minutes} 分钟后到达危险线",
      stateLabel: "压力状态",
      state: { normal: "正常", warning: "预警", critical: "危险", unknown: "未知" },
      actionLabel: "当前动作",
      action: {
        observing: "观察中",
        waiting: "等待空闲",
        confirming: "确认空闲",
        handoff: "重启交接",
        cooldown: "冷却中",
      },
      actionDetail: {
        waiting: "检测到任务正在运行，确认空闲后才会重启。",
        confirming: "已连续确认空闲，几秒后进入交接。",
        handoff: "正在重启整个 DSH Desktop。",
        cooldown: "冷却期内不会再次自动重启。",
      },
      cooldownLabel: "冷却剩余",
      cooldownNone: "无",
      staleBlips: "采样延迟 {count} 次都在提示前自行恢复（最大滞后 {lag}）",
      capabilityLabel: "自动重启能力",
      capabilityChecking: "正在自检 helper…",
      capabilityOk: "自动重启可用",
      capabilityOkEscape: "自动重启可用（新进程可脱离作业对象：{escape}）",
      capabilityUnavailable: "当前环境不支持自动重启：{reason}",
      enabledOn: "自动重启：已开启",
      enabledOff: "自动重启：已关闭（默认）",
      cancel: "取消本次待执行重启",
      cancelIdle: "当前没有可取消的待执行动作",
      cancelDone: "已取消本次待执行动作。",
      cancelFailed: "取消失败：{message}",
      refresh: "刷新",
      refreshing: "刷新中…",
      collapse: "收起",
      activityLabel: "活动检测",
      activityIdle: "空闲",
      activityBusy: "忙碌：{reason}",
      activityUnknown: "尚未检查",
      lastError: "最近错误（{source}）：{message}",
      lastEvent: "最近事件：{kind}（{time}）",
      lastRestart: "最近一次重启：{text}",
      restartSucceeded: "成功，新进程 PID {pid}",
      restartFailed: "失败：{reason}",
      restartNone: "还没有重启记录",
      restartMemory: "重启前 {before} → 重启后 {after}",
      disclosureTitle: "开启前请确认",
      disclosureQuit: "交接会绕过 Electron 壳的原生退出确认框；profile 与会话数据仍由 Host 的优雅 shutdown 落盘。",
      disclosure1: "该开关会重启整个 DSH Desktop（主进程及其全部子进程），不是只刷新界面。",
      disclosure2: "重启可能丢失未发送的草稿。",
      disclosure3: "触发条件：提交内存达到危险水位，且连续样本数达到设置值（默认 3 个）确认，且活动检测确认空闲。",
      disclosure4: "若提交内存压力来自其他软件，重启可能无效。",
      disclosure5: "冷却时长可配置（默认 30 分钟内最多重启一次）；每个危险 episode 最多尝试一次。",
      external: "外部软件造成的提交内存压力可能无法通过重启 DSH 解决。",
      footnote: "自动重启开关位于本插件的设置项中，更改后立即生效。",
      disclosure6: "重启门限：只有 DSH 进程树占到提交内存的 {gate} 才会自动重启；归因数据不可用时不会重启。",
      disclosure7: "崩溃续接默认关闭；开启后只会被中断（interrupted）的对话注入一条“先核对状态再继续”的提示，你手动停止的对话不会被续接。",
      attributionTitle: "提交内存归因",
      attributionSummary: "DSH 进程树 {count} 个进程 · {bytes} · 占系统提交 {share}",
      attributionAge: "（采样于 {age}前）",
      attributionNone: "归因数据暂不可用：{error}",
      attributionGroupLabel: "提交内存占用最高的程序",
      attributionGroupMembers: "展开 {count} 个进程",
      attributionGroupTruncated: "只列出前 {shown} 个",
      attributionGroupDshPart: "其中 DSH {bytes}",
      attributionGroupNote: "按进程名合并：同一程序的多个进程算一行，点开看每个 PID；同一程序的不同版本也会并到一行。",
      attributionDshTag: "DSH",
      killAction: "结束",
      killConfirm: "确认结束这个进程？",
      killConfirmYes: "结束进程",
      killConfirmNo: "取消",
      killBusy: "正在结束…",
      killDone: "已结束 PID {pid}",
      killError: "没能结束：{message}",
      killProtected: "Windows 关键进程，不在这里结束",
      killDsh: "DSH 自己的进程，不在这里结束",
      killStale: "进程列表已过期，等刷新后再试",
      killGone: "进程已经不在了",
      killReused: "PID 已被别的程序占用，已放弃",
      killUnavailable: "结束进程不可用：{message}",
      killGroupConfirm: "结束 {name} 的全部 {count} 个进程？",
      killGroupYes: "全部结束",
      killGroupDone: "已结束 {name}：{killed}/{count} 个进程",
      killGroupTruncated: "进程数看不全，已拒绝整组结束",
      killGroupUnknown: "程序列表已刷新，这个程序不在了",
      killNote: "结束按程序名整组执行；含 DSH 自身进程或 Windows 关键进程的整组会被拒绝。展开后也可以只结束某一个 PID。",
      incidentTitle: "事故现场",
      incidentNone: "还没有记录到预警或危险时刻的进程归因。",
      incidentRow: "{time} · 进入{state} · 提交 {pct}",
      incidentAttribution: "当时 DSH 占 {share}；最高：{top}",
      incidentAttributionNone: "当时没有可用的归因样本。",
      incidentFilled: "归因在 {time} 补采。",
      incidentFoot: "每次进入预警或危险记一条，保存在 ~/.dsh/memory-watchdog/incidents.json，保留最近 10 条。",
      orphanTitle: "遗留进程",
      orphanScan: "检查遗留进程",
      orphanScanning: "正在检查…",
      orphanNever: "还没有检查过上次运行遗留的 DSH 进程。",
      orphanNone: "没有发现上次运行遗留的 DSH 进程。",
      orphanFound: "{count} 个上次运行遗留的 DSH 进程，共约 {mb} 提交。",
      orphanItem: "PID {pid} · {name} · {mb} · 已运行 {age}",
      orphanExe: "可执行文件：{path}",
      orphanKill: "结束",
      orphanKillConfirm: "确认结束这个遗留进程？",
      orphanKillYes: "结束进程",
      orphanKillDone: "已结束 {name}（PID {pid}）。",
      orphanStale: "检查结果已过期，重新检查后再结束。",
      orphanFailed: "检查失败：{message}",
      orphanKillFailed: "没有结束：{message}",
      orphanUnsupported: "遗留进程检测需要 Windows。",
      orphanNote: "只列出安装目录下、不在当前进程树里、启动早于本次运行且父进程已消失的 DSH 进程；正在运行的另一份 DSH 不会被列出。结束前会重新核对 PID、名称、创建时间和进程树。",
      orphanFoot: "检测只读；结束是手工动作，每次只结束一个 PID。",
      pluginPressurePaused: "提交内存处于危险区间：自动堆采样已暂停（已推迟 {count} 次），压力恢复约一分钟后补一次。",
      pluginPressureBlocked: "压力危险期间不能采样、导出或写堆快照；恢复后再试。",
      pluginSamplingBudget: "自动采样已跳过 {count} 次：堆或提交余量超限，恢复后照常。",
      pluginSnapshotBlockedHeadroom: "堆快照已停用：当前堆 {heap}，预计需要 {need} 提交，可用只有 {available}。",
      pluginSnapshotBlockedHeap: "堆快照已停用：当前堆 {heap} 超过上限 {cap}，全量快照会占约 {factor} 倍内存。",
      pluginSnapshotTooLarge: "快照被拒绝：{reason}",
      residentGrowLabel: "增长盯梢（5 分钟窗口）",
      residentNone: "本轮采样没有进程在快速上涨（阈值 {grow}）",
      residentOther: "{name}（PID {pid}）在 {span} 里涨了 {delta}，现在 {mb}（已运行 {age}）—— 压力主要来自它，重启 DSH 不会把它降下来。",
      residentDsh: "{name}（PID {pid}）在 {span} 里涨了 {delta}，现在 {mb}（已运行 {age}）—— 这是 DSH 自己的进程。",
      residentExe: "可执行文件：{path}",
      groupGrowLabel: "程序合计增长盯梢（5 分钟窗口）",
      groupNone: "没有程序在 5 分钟内合计快速上涨（阈值 {grow}，至少 2 个进程）",
      groupOther: "{name}（{count} 个进程）在 {span} 内合计涨了 {delta}，现在 {mb} —— 单个进程都不大，合起来才是涨幅。",
      groupDsh: "{name}（{count} 个进程）在 {span} 内合计涨了 {delta}，现在 {mb} —— 这是 DSH 自己的一组进程。",
      gateLabel: "重启门限",
      gate: {
        passed: "已通过：DSH 是当前主要占用者。",
        disabled: "门限设为 0，已跳过占用判定。",
        unavailable: "归因数据不可用，已阻止自动重启。",
        stale: "归因数据已过期，已阻止自动重启。",
        "share-below": "DSH 只占 {share}，低于门限 {gate}，重启多半无益，已阻止。",
        unknown: "尚未完成归因采样。",
      },
      systemTitle: "虚拟内存配置（只读）",
      systemNone: "配置信息暂不可用：{error}",
      commitHeadroom: "提交上限 − 物理内存",
      commitUsed: "已提交 / 上限",
      unattributedTitle: "无主内存（只读）",
      unattributedNone: "还没有可用的归因样本。",
      unattributedLine: "进程合计 {process}（{processPct}）；其余 {remainder}（{remainderPct}）没有落到进程头上",
      unattributedPools: "内核分页池 {paged} · 非分页池 {nonpaged} · 系统缓存 {cache}",
      unattributedVerdict: {
        processes: "其余部分在误差线内，进程合计基本能解释提交。",
        kernel: "内核池覆盖了剩余部分的大头，多半来自驱动或内核分配。",
        cache: "系统缓存较大，剩余部分可能主要是文件缓存。",
        other: "剩余部分可能在驱动、共享页文件段，或无权读取的进程里。",
      },
      unattributedFoot: "进程合计只统计能打开句柄的 {accessible} / {total} 个进程；共享页文件段与无权读取的进程都计入「其余」，所以它不是给某个进程定罪。",
      pagefileLabel: "分页文件",
      pagefileNone: "未检测到分页文件",
      pagefileItem: "{path} · {size}",
      adviceLabel: "只读建议",
      advice: {
        "pagefile-ok": "分页文件与提交上限看起来正常。",
        "pagefile-none": "系统没有分页文件，提交上限几乎等于物理内存；建议设置至少 {suggestionMb} MiB。",
        "pagefile-small": "提交上限只比物理内存多 {headroomMb} MiB；建议把分页文件增大到至少 {suggestionMb} MiB。",
        "pagefile-system-volume": "分页文件只放在系统盘；若其他盘更空，可以考虑移出系统盘。",
        "pagefile-automatic": "分页文件由系统自动管理。",
        unknown: "建议项：{code}",
      },
      pagefileAction: "本插件不会修改任何系统设置；调整分页文件需要你自己在 Windows 虚拟内存设置里做，通常要重启生效。",
      healthTitle: "健康评分",
      healthScore: "{score} 分 · {grade}",
      healthGrade: {
        good: "良好",
        fair: "一般",
        poor: "偏差",
        bad: "很差",
        unknown: "未知",
      },
      healthPenaltyLabel: "主要扣分项",
      healthPenalty: "{label} −{penalty} 分 · {value}",
      healthPenaltyNone: "各项都没有明显扣分。",
      healthComponentsLabel: "构成（满分 100）",
      healthComponent: "{label} · 权重 {weight} · 扣 {penalty} 分 · {value}",
      healthNoData: "无数据",
      healthComponentLabels: {
        pressure: "提交内存压力",
        growth: "提交内存增长",
        crashes: "崩溃次数",
        plugins: "插件内存",
        loop: "事件循环延迟",
        renderer: "渲染进程堆",
      },
      healthFoot: "分数 = 100 − 各分项扣分之和；某一项没拿到数据时按 0 分扣，不会被当成问题。",
      adviceTitle: "建议清单",
      adviceSummary: "{total} 条建议 · 其中 {actions} 条是可执行动作",
      adviceTruncated: "只显示前 {shown} 条，共 {total} 条。",
      adviceNone: "目前没有需要处理的问题。",
      adviceKinds: {
        advice: "只读建议",
        action: "可执行动作",
      },
      adviceWhyLabel: "为什么",
      adviceHowLabel: "怎么做",
      adviceTexts: {
        "pressure-warning": "提交内存已进入预警区间：{pct}（危险线 {criticalPct}）。",
        "pressure-critical": "提交内存已进入危险区间：{pct}（危险线 {criticalPct}）。",
        "heap-near-limit": "JS 堆连续多个采样接近上限：{ratioPct}（{heapUsed} / {heapTotal}）。",
        "heap-external-growth": "堆外内存增长偏快：约 {rateMbPerHour} MiB/小时，当前 {externalBytes}。",
        "crash-recent": "{days} 天内 DSH 崩溃 {count} 次{oom}。",
        "plugin-growth": "{name} 的内存增长偏快：当前 {bytes}，每小时约 {growthBytesPerHour}（阈值 {leakMb}）。",
        "loop-latency": "事件循环 p99 延迟 {p99Ms} ms，已经能感到卡顿。",
        "process-warning": "进程警告累计 {total} 次（最多的是 {name} ×{count}）。",
        "resident-growth": "{name} 在 {span} 内涨了 {growthBytes}，现在 {bytes}。",
        "group-growth": "{name}（{count} 个进程）在 {spanMinutes} 分钟内合计涨了 {growthMb} MiB，现在约 {bytesMb} MiB。",
        "unattributed-memory": "提交里有 {remainder}（{remainderPct}%）没有落到进程头上（进程合计 {process}）；内核分页池 {paged}、非分页池 {nonpaged}、系统缓存 {cache}。",
        "renderer-heap": "渲染进程堆已用到 {usedBytes}。",
      },
      adviceHows: {
        pagefile: "在 Windows「系统属性 → 高级 → 性能设置 → 高级 → 虚拟内存」里调整分页文件，通常需要重启生效；本插件不会改动任何系统设置。",
        "restart-enabled": "自动重启已开启：确认空闲后会自动执行；也可以点「取消本次重启」放弃。",
        "restart-disabled": "自动重启默认关闭。想让它自己处理就在设置里打开自动重启，否则请手动保存进度后重启 DSH。",
        "plugin-reload": "在插件管理器里禁用再启用这个插件（热重载），观察内存是否回落。",
        "restart-or-profile": "打开一次堆快照看是谁占的，或保存进度后重启 DSH。",
        "plugin-check": "看「插件内存」一节是哪个插件在刷警告；本插件只计数，不拦截。",
        bundle: "点「下载诊断包」，把里面的崩溃与黑匣子一起看。",
        "close-app": "如果不是 DSH 的进程，关掉对应软件；如果是 DSH 的进程，更新到最新版并留一份诊断包。",
        "unattributed-check": "先看「无主内存」一节的判断：内核池大多半是驱动，缓存大可能是文件缓存；本插件只读，不会结束系统进程。",
        "renderer-reload": "关掉再打开面板能回收一部分渲染进程堆；持续上涨说明页面里有东西在泄漏。",
        gate: "这是重启前的门限检查，占用比例降到门限以下会自动放行，不需要额外操作。",
      },
      adviceFoot: "每条都标了是「只读建议」还是「可执行动作」；本插件不会修改系统设置，也不会替你重启插件。",
      rendererTitle: "渲染进程堆",
      rendererValue: "{used} / 上限 {limit}",
      rendererNoData: "渲染进程还没有上报堆用量（这个浏览器可能没有 performance.memory）。",
      rendererStale: "最后一次上报是 {age} 前，已过期；重新打开面板会再上报一次。",
      rendererFoot: "只是渲染进程的堆总量，不是插件归因：页面内没有对应的分配记录。",
      minidumpTitle: "崩溃转储（Crashpad）",
      minidumpNone: "还没有解析过。点下面的按钮读取 DSH 的 Crashpad 目录；没有转储时什么都不会读。",
      minidumpScan: "解析最近转储",
      minidumpScanning: "正在解析…",
      minidumpUnavailable: {
        "not-found": "没有找到 Crashpad 目录：当前 DSH 没有开启崩溃转储。",
        "no-dumps": "Crashpad 目录存在，但里面还没有 .dmp 文件。",
        "not-scanned": "还没有解析过。",
      },
      minidumpFailed: "解析失败：{message}",
      minidumpDir: "目录：{dir}",
      minidumpDump: "{time} · {bytes} · {label}",
      minidumpModules: "模块 {total} 个，占用最大的：{top}",
      minidumpMemory: "内存区间 {entries} 个 · 已提交 {committed} · 保留 {reserved}",
      minidumpFoot: "只读文件头、模块列表与内存信息表，不碰完整内存流；单个文件超过 512 MiB 会跳过。",
      reportDownload: "下载事故报告（Markdown）",
      reportBusy: "正在生成…",
      reportDone: "已生成 {filename}（{bytes}）",
      reportFailed: "报告生成失败：{message}",
      reportNone: "没有可用的转储或崩溃记录，暂不生成报告；Crashpad 未开启时先开启再复现。",
      reportFoot: "事故报告把压力、无主内存、转储、崩溃记录与建议合成一份 Markdown；只在有转储或崩溃记录时可下载。",
      crashTitle: "崩溃与内存事件（最近 {days} 天）",
      crashCounts: "DSH 崩溃 {crash} 次 · 系统内存事件 {event} 次",
      crashFaults: "应用故障 {fault} 次（含故障模块与异常码）",
      crashNone: "最近没有崩溃或内存事件记录",
      crashUnavailable: "时间线暂不可用：{error}",
      crashTrailTitle: "崩溃前黑匣子：{count} 个点，止于 {time}",
      crashTrailLine: "{time} · 提交 {pct} · 堆 {heap} / {total} · 外部 {external}",
      crashOom: "归类：{kind}",
      crashOomClasses: {
        "oom-heap": "堆内存耗尽",
        "oom-external": "堆外内存耗尽",
        "oom-system": "系统提交上限耗尽",
      },
      crashCodes: {
        "crash.renderer-oom": "渲染进程内存耗尽（OOM）",
        "crash.host-exit": "Host 进程退出",
        "crash.main": "主进程错误",
        "crash.renderer": "渲染进程错误",
        "crash.web-boot": "Web 启动失败",
        "crash.other": "DSH 错误",
        "crash.application-fault": "应用崩溃（含故障模块）",
        "crash.application-hang": "应用无响应",
        "system.resource-exhaustion": "Windows 报告虚拟内存耗尽",
        "system.low-virtual-memory": "Windows 低虚拟内存提示",
        "system.unexpected-shutdown": "系统意外关机",
      },
      historyTitle: "最近事件",
      historyNone: "还没有事件记录",
      historyKinds: {
        "pressure-normal": "压力恢复正常",
        "pressure-warning": "进入预警",
        "pressure-critical": "进入危险",
        "pressure-unknown": "采样丢失",
        "restart-attempt": "准备重启",
        "restart-handoff": "重启交接",
        "restart-failed": "重启失败",
        "resident-growing": "单进程增长",
        "group-growing": "程序合计增长",
        "snapshot-start": "开始写堆快照",
        "snapshot-end": "堆快照结束",
        "snapshot-blocked": "快照被拒绝",
      },
      historyItem: "{kind} · {pct} · {time}",
      historyFoot: "事件保存在 ~/.dsh/memory-watchdog/events.json，最多保留 50 条。",
      trendTitle: "长期趋势",
      trendNone: "还没有足够的数据，运行几小时后这里会出现每天的最高占用。",
      trendDay: "{day}",
      trendPeak: "最高 {pct}",
      trendActions: "{count} 次",
      trendSummary: "近 {days} 天 · 采样 {samples} 点 · 最高 {max}",
      trendFoot: "按本地时间每小时聚合，保存在 ~/.dsh/memory-watchdog/trend.json，保留 {days} 天。",
      forecastTitle: "多指标联合预测",
      forecastEta: "预计约 {minutes} 分钟后进入危险线（基于趋势外推）",
      forecastFlat: "{message}",
      forecastSlope: "斜率 {slope}%/小时 · 最新 {pct}",
      forecastInsufficient: "{message}",
      forecastUnavailable: "状态暂不可用，无法给出外推预测",
      forecastNoMessage: "需要更多趋势采样点",
      suspectTitle: "插件泄漏嫌疑评分",
      suspectEmpty: "数据不足：暂无可用于评分的信号",
      suspectRow: "{name} · {score} 分 · 主因 {signal}",
      suspectSignalRetention: "GC 后不回落",
      suspectSignalGrowth: "内存增长快",
      suspectSignalLoop: "事件循环延迟",
      suspectSignalUnknown: "未知",
      suspectEvidence: "保留率 {retention} · 增长 {growth} MB/小时 · 循环 p99 {loop} ms",
      preRestartTitle: "重启前诊断包",
      preRestartEmpty: "还没有重启前诊断包（自动重启触发时自动生成）",
      preRestartRow: "{time} · {trigger}",
      preRestartFiles: "文件：{files}",
      preRestartDownload: "下载",
      preRestartDownloadDone: "已下载 {file}",
      preRestartDownloadFailed: "下载失败：{message}",
      autoActionTitle: "自动处置统计",
      autoActionNone: "还没有自动处置记录",
      autoActionSummary: "累计 {count} 次 · 升级重启 {escalated} 次 · 平均降幅 {drop}",
      autoActionRow: "{time} · {type} · 降幅 {drop} · {result}",
      autoActionResultEscalated: "升级重启",
      autoActionResultStopped: "已恢复，未重启",
      autoActionType: { "gentle-gc": "强制 GC + 缓存清理", "hot-reload": "热重载插件", "hot-reload-skipped": "热重载跳过", unknown: "未知处置" },
      rendererSampleTitle: "渲染进程插件内存（client 上报）",
      rendererSampleEmpty: "暂无 client 插件上报的插件级内存",
      rendererSampleRow: "{name} · {bytes} · {source}{estimated}",
      rendererSampleEstimated: "（估算值）",
      rendererSampleFoot: "数据来自 client 插件定期上报；估算值来自卸载/重载前后差值，仅供参考。",
      chartTitle: "提交内存趋势图",
      chartRange: "范围：",
      chartRangeHour: "1 小时",
      chartRangeDay: "24 小时",
      chartRangeWeek: "7 天",
      chartEmpty: "暂无趋势数据",
      chartLegend: "虚线为预警/危险阈值 · 点为自动处置/重启",
      resumeTitle: "崩溃后自动续接",
      resumeOn: "已开启：DSH 重启后会自动续接被中断的对话。",
      resumeOff: "已关闭（默认）：不会自动注入任何消息。",
      resumeRule: "只续接被中断（interrupted）的 turn；手动停止（aborted）的对话永不续接；每个会话每 {window} 最多 {max} 次。",
      resumeScan: "立即扫描",
      resumeScanning: "正在扫描…",
      resumeScanDone: "扫描完成：候选 {candidates} 个，续接 {resumed} 个。",
      resumeScanDeferred: "扫描完成：{deferred} 个会话仍在静置期，稍后自动重试。",
      resumeScanFailed: "扫描失败：{message}",
      resumeScanUnavailable: "扫描失败：{code}",
      resumeLastScan: "上次扫描：{time}",
      resumeNever: "还没有扫描记录",
      resumeLedger: "续接记录",
      resumeHostNative: "宿主已启用原生会话恢复（sessionAutoResume）：本插件的续接会自动让位，不会重复注入恢复消息。",
      resumeHostNativeScan: "宿主原生会话恢复已接管，本次跳过了插件扫描。",
      resumeLedgerEmpty: "还没有续接记录",
      resumeLedgerItem: "{session} · 第 {turn} 轮 · {cause} · 共 {attempts} 次 · {time}",
      resumeCauseSelf: "自身中断",
      resumeCauseChild: "子代理中断",
      pluginTitle: "插件内存",
      pluginOn: "已开启：按插件统计定时器、事件监听与堆分配。",
      pluginOff: "已关闭：不会统计任何插件。",
      pluginInspectorMissing: "当前环境无法打开 inspector 会话，只能看结构计数，不能做堆采样。",
      pluginSamplingOff: "周期采样已关闭：点「采样一次」可手动分析。",
      pluginSamplingOn: "周期采样：每 {minutes} 分钟一次，窗口 {seconds} 秒。",
      pluginNeverSampled: "还没有采样记录",
      pluginLastSample: "上次采样：{time}",
      pluginNextSample: "下次采样：{time}",
      pluginCost: "上次采样开销：{seconds} 秒 · CPU {cpuPct} · 提交 {commit}",
      pluginCostIntrusive: "这次采样期间 CPU 偏高或提交内存增长明显，本窗口的数据可能受影响。",
      pluginCostNoCommit: "提交未知",
      pluginSample: "采样一次",
      pluginSampling: "采样中…（窗口 {seconds} 秒，期间界面可能略慢）",
      pluginSampleDone: "采样完成：窗口内分配 {bytes}。",
      pluginSampleFailed: "采样失败：{message}",
      pluginSampleUnavailable: "采样失败：{code}",
      pluginExport: "导出堆采样",
      pluginExportDone: "已导出 .heapprofile（{bytes}）。",
      pluginSnapshot: "堆快照",
      pluginSnapshotRunning: "正在写堆快照…",
      pluginSnapshotDone: "堆快照已写入：{path}（{bytes}）",
      pluginSnapshotFailed: "堆快照失败：{message}",
      pluginSnapshotDiff: "对比最近两次快照",
      pluginSnapshotDiffRunning: "正在解析两份快照…",
      pluginSnapshotDiffNeedTwo: "至少要有两份快照才能对比：先点两次「堆快照」。",
      pluginSnapshotDiffDone: "对比完成：堆总量 {older} → {newer}（{delta}，{ms} ms）",
      pluginSnapshotDiffFailed: "对比失败：{message}",
      pluginSnapshotDiffUnavailable: "对比失败：{code}",
      pluginDiffTitle: "最近两次堆快照的差异（按构造器）",
      pluginDiffSummary: "{older} → {newer} · 节点 {olderNodes} → {newerNodes} · 耗时 {ms} ms",
      pluginDiffEmpty: "两份快照之间没有可比较的差异",
      pluginDiffRow: "{name} · {older} → {newer}（{delta}）· {olderCount} → {newerCount} 个",
      pluginDiffFoot: "只读 snapshot 段（不含 edges），负数表示变小；只保留最近两份快照。",
      pluginHead: "插件 · 分配 · 占比 · 增长 · 定时器 · 监听",
      pluginEmpty: "还没有插件数据",
      pluginRisk: { high: "疑似泄漏", medium: "增长偏快", low: "正常", unknown: "数据不足" },
      pluginNotSampled: "未采样",
      pluginReason: { "bytes-growth": "字节增长", "handle-growth": "句柄增长", "short-span": "观察太短", "not-enough-data": "窗口不足" },
      pluginTotals: "窗口 {bytes} · 系统原生 {native} · 进程 RSS {rss} · V8 堆 {heap}",
      pluginCore: "DSH 核心 {bytes}",
      pluginRadar: "结构计数：定时器 {timers} · 监听 {listeners}",
      pluginInventory: "已安装插件 {count} 个（版本均已识别）",
      pluginAttributionOff: "结构计数无法归因到插件：已归因 {attributed} 次、丢弃 {unattributed} 次。",
      pluginAdvice: "建议只重载该插件（在插件管理器里单独停用再启用），不要重启整个 DSH。",
      pluginSites: "分配点 · {name}",
      pluginGc: "采样前强制 GC 回收 {bytes}（{ms} ms），增长只算真正存活的对象。",
      pluginFoot: "数据保存在 ~/.dsh/memory-watchdog/plugin-memory.json；采样只统计窗口内新分配且仍存活的对象。",
      pluginReloads: "热重载 {count} 次",
      pluginReload: "{name} · {time} · 保留字节差 {delta}（{before} → {after}）",
      pluginReloadOpen: "{name} · 已检测到卸载，等它重新加载后再对比字节",
      pluginFirstSeen: "启动后 {ms} 首次注册",
      pluginUptime: "宿主已运行 {uptime}，下面按「启动后多久第一次看到它注册定时器或监听」排序说明。",
      pluginFirstSeenNote: "这是首次可见注册时刻，不是精确加载耗时。",
      bundle: "下载诊断包",
      bundleBusy: "正在打包…",
      bundleDone: "已下载诊断包（{bytes}，{events} 条事件）。",
      bundleFailed: "诊断包下载失败：{message}",
      bundleNote: "诊断包是单个 JSON：含状态摘要、最近事件、趋势、插件记录、黑匣子；用户目录已替换成 ~，不含堆快照与日志正文。",
      signalsTitle: "运行时信号",
      signalsLoop: "事件循环延迟 p99 {p99} ms · 均值 {mean} ms · 峰值 {max} ms",
      signalsLoopNone: "事件循环延迟还在采集中",
      signalsHandles: "活动句柄 {total} 个 · 最近一分钟变化 {trend} · {types}",
      signalsHandlesNone: "还没有句柄计数",
      signalsWarnings: "进程警告 {total} 次 · {names}",
      signalsWarningsNone: "没有进程警告",
      signalsUncaught: "未捕获异常 {total} 次（进程已退出，记录来自崩溃前的最后一条）",
      signalsFoot: "句柄计数每 5 秒一次；警告与未捕获异常只计数，不拦截、不改变进程行为。",
      blackboxTitle: "上次运行最后 60 秒",
      blackboxLine: "{time} · {pct} · RSS {rss} · 堆 {heap} · {state}",
      blackboxRenderer: "渲染进程堆 {renderer}（总计 {total}）",
      blackboxNone: "还没有上次运行的黑匣子记录",
      capabilityHints: {
        platform: "自动重启需要 64 位 Windows，当前环境不满足；监控与预警仍在运行。",
        powershell: "找不到系统 PowerShell，自动重启不可用；监控与预警仍在运行。",
        job: "helper 位于 Windows 作业对象（Job Object）内，且实测新进程脱离不开这个作业，自动重启在这种环境下会失败关闭；监控、归因和崩溃时间线照常运行。若这个作业是启动器带进来的（从终端或 agent 里拉起 DSH），改从任务栏 / 资源管理器（或开机自启）启动就能绕开；若作业是 DSH 自己创建的，换启动方式也无效。",
        generic: "helper 自检未通过，自动重启已停用；监控与预警仍在运行。",
      },
      copyDiagnostics: "复制诊断信息",
      copyDone: "诊断信息已复制到剪贴板。",
      copyFailed: "复制失败，请手动截图或导出事件。",
      exportEvents: "导出事件 JSON",
      exportDone: "事件已导出为 JSON 文件。",
      exportFailed: "导出失败：{message}",
      toast: {
        "pressure.normal": "内存压力已恢复正常。",
        "pressure.warning": "提交内存进入预警区间：{pct}{eta}。",
        "pressure.critical": "提交内存进入危险区间：{pct}{eta}；若已开启自动重启，将在确认空闲后执行。",
        "pressure.unknown": "内存采样不可用，自动重启已暂停。",
        "action.waiting": "内存危险，但有任务正在运行，等待空闲。",
        "action.waitingReminder": "仍在等待空闲：{reason}",
        "action.confirming": "已确认空闲，准备重启 DSH Desktop。",
        "action.confirmationCanceled": "宽限期内出现新任务，已取消本次确认。",
        "action.canceled.recovered": "内存压力恢复，已取消待执行重启。",
        "action.canceled.disabled": "自动重启已关闭，待执行动作已取消。",
        "action.canceled.user": "已取消本次待执行重启。",
        "action.canceled.capability": "自动重启能力不可用，已取消：{reason}",
        "restart.attempt": "正在准备重启 DSH Desktop…",
        "restart.handoff": "交接已开始，DSH Desktop 即将重启。",
        "restart.failed": "重启失败：{reason}",
        "restart.succeeded": "DSH Desktop 已重启（PID {newPid}）。",
        "capability.available": "自动重启能力自检已通过。",
        "capability.unavailable": "自动重启不可用：{reason}",
        "collector.failed": "内存采集失败：{message}",
        "collector.malformed": "采集输出异常，已重启采集进程：{message}",
        "collector.recovered": "内存采集已恢复。",
        "settings.autoRestart.on": "自动重启已开启。",
        "settings.autoRestart.off": "自动重启已关闭。",
        "settings.thresholds": "阈值已更新：预警 {warningPct} / 危险 {criticalPct} / 确认 {confirmSamples} 个样本 / 冷却 {cooldownMinutes} 分钟 / 门限 {restartGatePct}。",
        "settings.resume.on": "崩溃后自动续接已开启。",
        "settings.resume.off": "崩溃后自动续接已关闭。",
        "settings.plugins": "插件内存设置已更新。",
        "settings.incidentSnapshot": "事故现场记录设置已更新。",
        "settings.orphanScan": "遗留进程自动检查设置已更新。",
        "settings.pressureBackoff": "压力退让设置已更新。",
        "settings.groupWatch.on": "程序合计增长盯梢已开启。",
        "settings.groupWatch.off": "程序合计增长盯梢已关闭。",
        "sampling.paused": "提交内存危险：已暂停自动插件堆采样，避免守护自己增加压力。",
        "sampling.resumed": "压力已离开危险区间：插件堆采样已恢复，约一分钟后补一次。",
        "orphan.found": "发现 {count} 个上次运行遗留的 DSH 进程（约 {mb} 提交），可在「遗留进程」里逐个结束。",
        "orphan.kill": "已结束遗留进程 {name}（PID {pid}，约 {mb} MB 提交）。",
        "orphan.kill.failed": "结束遗留进程失败：{message}",
        "attribution.resident-growing": "内存增长盯梢：{name}（PID {pid}）在 {spanMinutes} 分钟内涨了 {deltaMb} MB，现在 {mb} MB。",
        "attribution.group-growing": "内存增长盯梢：{name}（{count} 个进程）在 {spanMinutes} 分钟内合计涨了 {deltaMb} MB，现在 {mb} MB。",
        "process.kill": "已结束进程 {name}（PID {pid}，约 {mb} MB 提交）。",
        "process.killGroup": "已结束 {name} 的 {killed} 个进程（约 {mb} MB 提交）。",
        "process.kill.failed": "结束进程失败：{message}",
        "action.skipped.external": "提交内存压力主要来自其他软件（DSH 占 {sharePct}），本次危险 episode 不会自动重启。",
        "heap.near-limit": "JS 堆连续多个采样接近上限：{pct}（{heapUsedBytes} / {heapTotalBytes}）。若继续增长，进程可能在系统提交上限之前先因堆耗尽退出。",
        "heap.external-growth": "堆外内存（Buffer/ArrayBuffer）增长偏快：约 {rateMb}/小时，当前外部 {externalBytes}，其中 ArrayBuffer {arrayBuffersBytes}。",
      },
      toastFallback: "内存守护事件：{code}",
      toastClose: "关闭",
      cancelInProgress: "正在取消…",
    };

    const en = {
      title: "DSH Memory Guard",
      subtitle: "Watches Windows commit memory. Automatic restart is off by default.",
      activityTitle: "Memory guard",
      panelLine: "Memory {pct} · {available} available",
      panelWarning: "Memory warning {pct} · {available} available",
      panelCritical: "Memory critical {pct} · {available} available",
      panelEta: " · ~{minutes} min to the critical line",
      panelUnknown: "Memory state unknown",
      panelDrawerTitle: "Commit attribution",
      panelDrawerEmpty: "No attribution yet",
      panelDrawerGroup: "{name} · {bytes}",
      panelDrawerGroupCount: "{name} · {bytes} ({count} procs)",
      panelDrawerAdvice: "Top advice: {text}",
      generalRowTitle: "Memory guard",
      generalRowMeta: "Auto restart: {restart} · Crash resume: {resume}",
      settingsNav: "Memory guard",
      settingsIntro: "Commit memory monitoring, leak suspicion scoring, automated response and pre-restart diagnostic bundles.",
      tabOverview: "Overview",
      tabMemory: "Memory",
      tabDiagnostics: "Diagnostics",
      tabInsights: "Insights",
      openPanel: "Open memory guard panel",
      openPanelHint: "Open the plugin page for the full memory guard panel",
      openPanelFallback: "Plugin page not found. Open dsh-memory-watchdog from the Plugins menu on the left.",
      toggleOn: "on",
      toggleOff: "off",
      version: "version {version}",
      githubLabel: "GitHub",
      githubHint: "View the source, report an issue or leave a star on GitHub",
      loading: "Reading status…",
      offline: "Cannot reach the plugin Host: {message}. Monitoring may be interrupted, or DSH Desktop is restarting.",
      unsupported: "Automatic restart is not supported here. Monitoring and warnings keep running: {reason}",
      pressureTitle: "System memory",
      used: "Committed",
      limit: "Commit limit",
      pct: "Used",
      available: "Available commit",
      physical: "Physical memory",
      hostRss: "Host RSS",
      sampleAge: "Sample age",
      stale: "Sample is stale; pressure state is unavailable",
      etaLabel: "ETA to critical",
      etaLine: "About {duration} to the critical line at the current rate (critical at {pct})",
      etaPill: "about {duration} to critical",
      etaSoon: "critical line reached",
      etaToast: ", about {minutes} minutes to the critical line at the current rate",
      stateLabel: "Pressure",
      state: { normal: "normal", warning: "warning", critical: "critical", unknown: "unknown" },
      actionLabel: "Action",
      action: {
        observing: "observing",
        waiting: "waiting for idle",
        confirming: "confirming idle",
        handoff: "restart handoff",
        cooldown: "cooling down",
      },
      actionDetail: {
        waiting: "A task is running. The restart waits for a confirmed idle window.",
        confirming: "Idle has been confirmed. The handoff starts in a few seconds.",
        handoff: "Restarting the entire DSH Desktop.",
        cooldown: "No automatic restart will happen during the cooldown.",
      },
      cooldownLabel: "Cooldown remaining",
      cooldownNone: "none",
      staleBlips: "{count} sample delays recovered before any toast (worst lag {lag})",
      capabilityLabel: "Automatic restart capability",
      capabilityChecking: "Checking the helper…",
      capabilityOk: "Automatic restart is available",
      capabilityOkEscape: "Automatic restart is available (new processes escape the job: {escape})",
      capabilityUnavailable: "Automatic restart is unavailable: {reason}",
      enabledOn: "Automatic restart: on",
      enabledOff: "Automatic restart: off (default)",
      cancel: "Cancel the pending restart",
      cancelIdle: "There is no pending action to cancel",
      cancelDone: "The pending action was canceled.",
      cancelFailed: "Cancel failed: {message}",
      refresh: "Refresh",
      refreshing: "Refreshing…",
      collapse: "Collapse",
      activityLabel: "Activity check",
      activityIdle: "idle",
      activityBusy: "busy: {reason}",
      activityUnknown: "not checked yet",
      lastError: "Last error ({source}): {message}",
      lastEvent: "Last event: {kind} ({time})",
      lastRestart: "Last restart: {text}",
      restartSucceeded: "succeeded, new PID {pid}",
      restartFailed: "failed: {reason}",
      restartNone: "No restart has been attempted yet",
      restartMemory: "commit {before} before → {after} after",
      disclosureTitle: "Before you enable it",
      disclosureQuit: "The handoff bypasses the Electron shell's native quit confirmation. Profile and session data are still flushed by the Host's graceful shutdown.",
      disclosure1: "The switch restarts the entire DSH Desktop (the main process and all of its children), not just the UI.",
      disclosure2: "Restarting can discard unsent drafts.",
      disclosure3: "It triggers only when commit memory is critical, the configured number of consecutive samples confirm it, and the activity check reports idle.",
      disclosure4: "If the commit pressure comes from other software, restarting may not help.",
      disclosure5: "At most one restart per configured cooldown (30 minutes by default), and at most one attempt per critical episode.",
      external: "Commit pressure caused by other software may not be solvable by restarting DSH.",
      footnote: "The automatic-restart switch lives in this plugin's settings and applies immediately.",
      disclosure6: "Restart gate: the restart only runs when the DSH process tree holds at least {gate} of the commit charge; it stays blocked while attribution data is unavailable.",
      disclosure7: "Crash resume is off by default. When it is on, only turns that were interrupted get one injected “verify the state, then continue” message; turns you canceled yourself are never resumed.",
      attributionTitle: "Commit attribution",
      attributionSummary: "DSH process tree: {count} processes · {bytes} · {share} of the system commit charge",
      attributionAge: " (sampled {age} ago)",
      attributionNone: "Attribution data is unavailable: {error}",
      attributionGroupLabel: "Largest commit consumers by program",
      attributionGroupMembers: "Expand {count} processes",
      attributionGroupTruncated: "top {shown} listed",
      attributionGroupDshPart: "{bytes} of it is DSH",
      attributionGroupNote: "Grouped by process name, so one program is a single row; expand it for per-process detail. Different versions of the same program also share a row.",
      attributionDshTag: "DSH",
      killAction: "End",
      killConfirm: "End this process?",
      killConfirmYes: "End process",
      killConfirmNo: "Cancel",
      killBusy: "Ending…",
      killDone: "PID {pid} ended",
      killError: "Could not end it: {message}",
      killProtected: "Critical Windows process; refusing to end it",
      killDsh: "A DSH process; not ended from here",
      killStale: "The process list is stale; wait for the next refresh",
      killGone: "The process is already gone",
      killReused: "The PID now belongs to another program; gave up",
      killUnavailable: "Process kill unavailable: {message}",
      killGroupConfirm: "End all {count} processes of {name}?",
      killGroupYes: "End all",
      killGroupDone: "Ended {name}: {killed}/{count} processes",
      killGroupTruncated: "The process list is incomplete; whole-program kill refused",
      killGroupUnknown: "The program list refreshed and this program is gone",
      killNote: "End acts on the whole program by name; groups that contain DSH processes or critical Windows processes are refused. Expand a row to end a single PID instead.",
      incidentTitle: "Incident snapshots",
      incidentNone: "No warning or critical transition has captured an attribution snapshot yet.",
      incidentRow: "{time} · entered {state} · commit {pct}",
      incidentAttribution: "DSH held {share}; largest: {top}",
      incidentAttributionNone: "No attribution sample was available at that moment.",
      incidentFilled: "Attribution filled in at {time}.",
      incidentFoot: "One entry per warning/critical transition, kept in ~/.dsh/memory-watchdog/incidents.json (last 10).",
      orphanTitle: "Leftover processes",
      orphanScan: "Check for leftovers",
      orphanScanning: "Checking…",
      orphanNever: "Leftover DSH processes from a previous run have not been checked yet.",
      orphanNone: "No DSH processes were left over from a previous run.",
      orphanFound: "{count} leftover DSH processes from a previous run, about {mb} of commit.",
      orphanItem: "PID {pid} · {name} · {mb} · running {age}",
      orphanExe: "executable: {path}",
      orphanKill: "End",
      orphanKillConfirm: "End this leftover process?",
      orphanKillYes: "End process",
      orphanKillDone: "Ended {name} (PID {pid}).",
      orphanStale: "The scan is stale; check again before ending anything.",
      orphanFailed: "Check failed: {message}",
      orphanKillFailed: "Could not end it: {message}",
      orphanUnsupported: "Leftover detection needs Windows.",
      orphanNote: "Only DSH processes under the install root, outside the current tree, started before this run and whose parent chain ends at a dead pid are listed; a second, still-running DSH instance is never listed. Ending one re-checks the pid, image name, creation time and tree membership first.",
      orphanFoot: "Detection is read-only; ending is manual and acts on one PID at a time.",
      pluginPressurePaused: "Commit pressure is critical: automatic heap sampling is paused ({count} deferred) and resumes about a minute after recovery.",
      pluginPressureBlocked: "Heap sampling, export and snapshots are unavailable while pressure is critical; retry after it recovers.",
      pluginSamplingBudget: "Automatic sampling was skipped {count} times: heap or commit headroom over the limit; it resumes on its own.",
      pluginSnapshotBlockedHeadroom: "Heap snapshots are disabled: the live heap is {heap}, a snapshot needs about {need} of commit and only {available} is available.",
      pluginSnapshotBlockedHeap: "Heap snapshots are disabled: the live heap is {heap}, above the {cap} cap; a full snapshot would need about {factor}x that.",
      pluginSnapshotTooLarge: "Snapshot refused: {reason}",
      residentGrowLabel: "Growth watch (5-minute window)",
      residentNone: "No process is climbing right now (threshold {grow})",
      residentOther: "{name} (PID {pid}) grew {delta} within {span} and now holds {mb} (running {age}). The pressure comes from it; restarting DSH will not release it.",
      residentDsh: "{name} (PID {pid}) grew {delta} within {span} and now holds {mb} (running {age}). This one belongs to DSH.",
      residentExe: "executable: {path}",
      groupGrowLabel: "Program growth watch (5-minute window)",
      groupNone: "No program is climbing as a whole right now (threshold {grow}, at least 2 processes)",
      groupOther: "{name} ({count} processes) added {delta} together within {span} and now holds {mb} — no single process stood out, the sum did.",
      groupDsh: "{name} ({count} processes) added {delta} together within {span} and now holds {mb}. This is DSH's own process group.",
      gateLabel: "Restart gate",
      gate: {
        passed: "Passed: DSH is the main committer right now.",
        disabled: "Gate is 0%, so the committer check is skipped.",
        unavailable: "Attribution data is unavailable, so automatic restart is blocked.",
        stale: "Attribution data is stale, so automatic restart is blocked.",
        "share-below": "DSH holds only {share}, below the {gate} gate, so restarting would not help. Blocked.",
        unknown: "Attribution has not been sampled yet.",
      },
      systemTitle: "Virtual memory setup (read-only)",
      systemNone: "System information is unavailable: {error}",
      commitHeadroom: "Commit limit − physical memory",
      commitUsed: "Committed / limit",
      unattributedTitle: "Unattributed commit (read-only)",
      unattributedNone: "No usable attribution sample yet.",
      unattributedLine: "Readable processes account for {process} ({processPct}); {remainder} ({remainderPct}) is not owned by any process",
      unattributedPools: "Kernel paged pool {paged} · nonpaged pool {nonpaged} · system cache {cache}",
      unattributedVerdict: {
        processes: "The remainder is inside the error line; process totals explain the commit.",
        kernel: "Kernel pools cover most of the remainder, so a driver or kernel allocation is the likely source.",
        cache: "The system cache is large, so the remainder may mostly be file cache.",
        other: "The remainder may sit in drivers, shared pagefile sections, or processes whose handles could not be opened.",
      },
      unattributedFoot: "Process totals only include the {accessible} of {total} processes whose handles could be opened; shared pagefile sections and unreadable processes land in the remainder, so this is not a verdict against one process.",
      pagefileLabel: "Paging files",
      pagefileNone: "No paging file was detected",
      pagefileItem: "{path} · {size}",
      adviceLabel: "Read-only advice",
      advice: {
        "pagefile-ok": "The pagefile and commit limit look healthy.",
        "pagefile-none": "There is no paging file, so the commit limit is almost the same as physical memory. Consider at least {suggestionMb} MiB.",
        "pagefile-small": "The commit limit is only {headroomMb} MiB above physical memory. Consider growing the pagefile to at least {suggestionMb} MiB.",
        "pagefile-system-volume": "Every pagefile sits on the system volume. If another drive has more free space, consider moving it off the system drive.",
        "pagefile-automatic": "The pagefile is managed automatically by Windows.",
        unknown: "Advice: {code}",
      },
      pagefileAction: "This plugin never changes system settings. Adjusting the pagefile is a Windows virtual-memory setting you have to change yourself, and it usually needs a reboot.",
      healthTitle: "Health score",
      healthScore: "{score} · {grade}",
      healthGrade: {
        good: "good",
        fair: "fair",
        poor: "poor",
        bad: "bad",
        unknown: "unknown",
      },
      healthPenaltyLabel: "Biggest deductions",
      healthPenalty: "{label} −{penalty} · {value}",
      healthPenaltyNone: "Nothing is deducting points right now.",
      healthComponentsLabel: "Breakdown (out of 100)",
      healthComponent: "{label} · weight {weight} · −{penalty} · {value}",
      healthNoData: "no data",
      healthComponentLabels: {
        pressure: "commit pressure",
        growth: "commit growth",
        crashes: "crashes",
        plugins: "plugin memory",
        loop: "event-loop latency",
        renderer: "renderer heap",
      },
      healthFoot: "Score = 100 minus every deduction. A component without data deducts nothing, so a probe that has not run yet is never counted as a problem.",
      adviceTitle: "Recommendations",
      adviceSummary: "{total} items · {actions} of them are actions",
      adviceTruncated: "Showing the first {shown} of {total}.",
      adviceNone: "Nothing needs attention right now.",
      adviceKinds: {
        advice: "read-only advice",
        action: "action",
      },
      adviceWhyLabel: "Why",
      adviceHowLabel: "What to do",
      adviceTexts: {
        "pressure-warning": "Commit charge is in the warning band: {pct} (critical at {criticalPct}).",
        "pressure-critical": "Commit charge is in the critical band: {pct} (critical at {criticalPct}).",
        "heap-near-limit": "The JS heap has been near its limit for several samples: {ratioPct} ({heapUsed} / {heapTotal}).",
        "heap-external-growth": "Off-heap memory is growing fast: about {rateMbPerHour} MiB/hour, now {externalBytes}.",
        "crash-recent": "{count} DSH crashes in {days} days{oom}.",
        "plugin-growth": "{name} is growing fast: {bytes} now, about {growthBytesPerHour} per hour (threshold {leakMb}).",
        "loop-latency": "Event-loop p99 latency is {p99Ms} ms, which is enough to feel sluggish.",
        "process-warning": "{total} process warnings so far (top: {name} ×{count}).",
        "resident-growth": "{name} grew {growthBytes} within {span} and now holds {bytes}.",
        "group-growth": "{name} ({count} processes) added {growthMb} MiB together within {spanMinutes} minutes and now holds about {bytesMb} MiB.",
        "unattributed-memory": "{remainder} ({remainderPct}%) of commit belongs to no process (readable processes total {process}); kernel paged pool {paged}, nonpaged pool {nonpaged}, system cache {cache}.",
        "renderer-heap": "The renderer heap is using {usedBytes}.",
      },
      adviceHows: {
        pagefile: "Change the paging file in Windows System Properties → Advanced → Performance settings → Advanced → Virtual memory; it usually needs a reboot. This plugin never changes system settings.",
        "restart-enabled": "Automatic restart is on: it will run once the machine is idle, or you can press cancel to skip this episode.",
        "restart-disabled": "Automatic restart is off by default. Turn it on in settings if you want it handled, otherwise save your work and restart DSH yourself.",
        "plugin-reload": "Disable and re-enable the plugin in the plugin manager (hot reload) and watch whether its memory drops.",
        "restart-or-profile": "Take a heap snapshot to see who is holding it, or save your work and restart DSH.",
        "plugin-check": "The plugin memory section names the plugin producing the warnings; this plugin only counts them.",
        bundle: "Download the diagnostics bundle and read the crash and blackbox data together.",
        "close-app": "If it is not a DSH process, close that application; if it is, update DSH and keep a diagnostics bundle.",
        "unattributed-check": "Read the verdict in the \"Unattributed commit\" section first: a large kernel pool usually means a driver, a large cache means file caching. This plugin is read-only and never ends system processes.",
        "renderer-reload": "Closing and reopening the panel frees part of the renderer heap; if it keeps climbing, something in the page leaks.",
        gate: "This is the pre-restart gate check. It clears by itself once the share drops below the gate, so no action is needed.",
      },
      adviceFoot: "Every entry is labelled either read-only advice or an action; this plugin never changes system settings and never restarts plugins for you.",
      rendererTitle: "Renderer heap",
      rendererValue: "{used} / limit {limit}",
      rendererNoData: "The renderer has not reported its heap size (this browser may not expose performance.memory).",
      rendererStale: "The last report is {age} old and is treated as stale; reopening the panel reports again.",
      rendererFoot: "This is the renderer heap total, not per-plugin attribution: the page has no allocation records for that.",
      minidumpTitle: "Crash dumps (Crashpad)",
      minidumpNone: "Not parsed yet. The button below reads the DSH Crashpad directory; when there are no dumps it reads nothing.",
      minidumpScan: "Parse latest dumps",
      minidumpScanning: "Parsing…",
      minidumpUnavailable: {
        "not-found": "No Crashpad directory was found: this DSH build does not collect crash dumps.",
        "no-dumps": "The Crashpad directory exists but holds no .dmp files yet.",
        "not-scanned": "Not parsed yet.",
      },
      minidumpFailed: "Parse failed: {message}",
      minidumpDir: "Directory: {dir}",
      minidumpDump: "{time} · {bytes} · {label}",
      minidumpModules: "{total} modules; largest: {top}",
      minidumpMemory: "{entries} memory ranges · committed {committed} · reserved {reserved}",
      minidumpFoot: "Only the header, module list and memory info list are read, never the full memory streams; files above 512 MiB are skipped.",
      reportDownload: "Download incident report (Markdown)",
      reportBusy: "Generating…",
      reportDone: "Generated {filename} ({bytes})",
      reportFailed: "Could not build the report: {message}",
      reportNone: "No dumps or crash records to report yet. Enable Crashpad and reproduce the crash first.",
      reportFoot: "The incident report combines pressure, unattributed commit, dumps, crash records and recommendations into one Markdown file; it is only offered when a dump or a crash record exists.",
      crashTitle: "Crashes and memory events (last {days} days)",
      crashCounts: "{crash} DSH crashes · {event} system memory events",
      crashFaults: "{fault} application faults (with faulting module and exception code)",
      crashNone: "No crash or memory events in this window",
      crashUnavailable: "The timeline is unavailable: {error}",
      crashTrailTitle: "Blackbox before the crash: {count} points, ending {time}",
      crashTrailLine: "{time} · commit {pct} · heap {heap} / {total} · external {external}",
      crashOom: "Classification: {kind}",
      crashOomClasses: {
        "oom-heap": "JS heap exhausted",
        "oom-external": "off-heap memory exhausted",
        "oom-system": "system commit limit exhausted",
      },
      crashCodes: {
        "crash.renderer-oom": "Renderer ran out of memory (OOM)",
        "crash.host-exit": "Host process exited",
        "crash.main": "Main process error",
        "crash.renderer": "Renderer error",
        "crash.web-boot": "Web boot failure",
        "crash.other": "DSH error",
        "crash.application-fault": "Application crash (faulting module known)",
        "crash.application-hang": "Application hang",
        "system.resource-exhaustion": "Windows reported virtual memory exhaustion",
        "system.low-virtual-memory": "Windows low virtual memory warning",
        "system.unexpected-shutdown": "Unexpected system shutdown",
      },
      historyTitle: "Recent events",
      historyNone: "No events recorded yet",
      historyKinds: {
        "pressure-normal": "pressure back to normal",
        "pressure-warning": "entered warning",
        "pressure-critical": "entered critical",
        "pressure-unknown": "sampling lost",
        "restart-attempt": "restart prepared",
        "restart-handoff": "restart handoff",
        "restart-failed": "restart failed",
        "resident-growing": "process growth",
        "group-growing": "program growth",
        "snapshot-start": "heap snapshot started",
        "snapshot-end": "heap snapshot finished",
        "snapshot-blocked": "snapshot refused",
      },
      historyItem: "{kind} · {pct} · {time}",
      historyFoot: "Events are kept in ~/.dsh/memory-watchdog/events.json, up to 50 entries.",
      trendTitle: "Long-term trend",
      trendNone: "Not enough data yet; daily peaks appear here after a few hours of running.",
      trendDay: "{day}",
      trendPeak: "peak {pct}",
      trendActions: "{count} act",
      trendSummary: "Last {days} days · {samples} samples · peak {max}",
      trendFoot: "Aggregated per local hour and stored in ~/.dsh/memory-watchdog/trend.json, kept for {days} days.",
      forecastTitle: "Combined forecast",
      forecastEta: "Projected to reach critical in about {minutes} minutes (trend extrapolated)",
      forecastFlat: "{message}",
      forecastSlope: "slope {slope}%/hour · latest {pct}",
      forecastInsufficient: "{message}",
      forecastUnavailable: "Status unavailable; no forecast can be given",
      forecastNoMessage: "Not enough trend samples yet",
      suspectTitle: "Plugin leak-suspect score",
      suspectEmpty: "Not enough data: no signals available for scoring",
      suspectRow: "{name} · {score}/100 · main signal {signal}",
      suspectSignalRetention: "no drop after GC",
      suspectSignalGrowth: "fast memory growth",
      suspectSignalLoop: "event-loop delay",
      suspectSignalUnknown: "unknown",
      suspectEvidence: "retention {retention} · growth {growth} MB/h · loop p99 {loop} ms",
      preRestartTitle: "Pre-restart diagnostics",
      preRestartEmpty: "No pre-restart package yet (generated automatically on an automatic restart)",
      preRestartRow: "{time} · {trigger}",
      preRestartFiles: "Files: {files}",
      preRestartDownload: "Download",
      preRestartDownloadDone: "Downloaded {file}",
      preRestartDownloadFailed: "Download failed: {message}",
      autoActionTitle: "Automatic remediation stats",
      autoActionNone: "No automatic remediation recorded yet",
      autoActionSummary: "Total {count} · escalated to restart {escalated} · average drop {drop}",
      autoActionRow: "{time} · {type} · drop {drop} · {result}",
      autoActionResultEscalated: "escalated to restart",
      autoActionResultStopped: "recovered, no restart",
      autoActionType: { "gentle-gc": "Forced GC + cache cleanup", "hot-reload": "Hot-reloaded plugin", "hot-reload-skipped": "Hot reload skipped", unknown: "Unknown action" },
      rendererSampleTitle: "Renderer plugin memory (client-reported)",
      rendererSampleEmpty: "No client-reported per-plugin memory yet",
      rendererSampleRow: "{name} · {bytes} · {source}{estimated}",
      rendererSampleEstimated: " (estimated)",
      rendererSampleFoot: "From periodic client-plugin reports; estimated values come from unload/reload deltas and are indicative only.",
      chartTitle: "Commit memory trend",
      chartRange: "Range:",
      chartRangeHour: "1h",
      chartRangeDay: "24h",
      chartRangeWeek: "7d",
      chartEmpty: "No trend data",
      chartLegend: "Dashed lines are warning/critical thresholds · dots mark remediations/restarts",
      resumeTitle: "Resume after a crash",
      resumeOn: "On: interrupted conversations are resumed automatically after DSH restarts.",
      resumeOff: "Off (default): no message is ever injected automatically.",
      resumeRule: "Only interrupted turns are resumed; turns you canceled yourself never are; at most {max} attempts per session per {window}.",
      resumeScan: "Scan now",
      resumeScanning: "Scanning…",
      resumeScanDone: "Scan finished: {candidates} candidates, {resumed} resumed.",
      resumeScanDeferred: "Scan finished: {deferred} sessions are still inside the quiet period and will be retried.",
      resumeScanFailed: "Scan failed: {message}",
      resumeScanUnavailable: "Scan failed: {code}",
      resumeLastScan: "Last scan: {time}",
      resumeNever: "No scan has run yet",
      resumeLedger: "Resume ledger",
      resumeHostNative: "The host-native session auto-resume is enabled (sessionAutoResume): the watchdog defers to it and never injects a second recovery message.",
      resumeHostNativeScan: "The host-native auto-resume owns this run; the watchdog scan was skipped.",
      resumeLedgerEmpty: "Nothing has been resumed yet",
      resumeLedgerItem: "{session} · turn {turn} · {cause} · {attempts} attempts · {time}",
      resumeCauseSelf: "interrupted itself",
      resumeCauseChild: "subagent interrupted",
      pluginTitle: "Plugin memory",
      pluginOn: "On: timers, event listeners and heap allocations are counted per plugin.",
      pluginOff: "Off: no plugin is inspected.",
      pluginInspectorMissing: "This environment cannot open an inspector session, so only handle counts are available; heap sampling is disabled.",
      pluginSamplingOff: "Periodic sampling is off. Use “Sample once” for a manual analysis.",
      pluginSamplingOn: "Periodic sampling: every {minutes} min, {seconds}s window.",
      pluginNeverSampled: "No sample has run yet",
      pluginLastSample: "Last sample: {time}",
      pluginNextSample: "Next sample: {time}",
      pluginCost: "Last sample cost: {seconds}s · CPU {cpuPct} · commit {commit}",
      pluginCostIntrusive: "CPU was high or commit charge grew noticeably during this sample, so this window may be disturbed.",
      pluginCostNoCommit: "commit unknown",
      pluginSample: "Sample once",
      pluginSampling: "Sampling… ({seconds}s window; the UI may feel slower)",
      pluginSampleDone: "Sampled: {bytes} allocated in the window.",
      pluginSampleFailed: "Sampling failed: {message}",
      pluginSampleUnavailable: "Sampling failed: {code}",
      pluginExport: "Export heap profile",
      pluginExportDone: "Exported a .heapprofile ({bytes}).",
      pluginSnapshot: "Heap snapshot",
      pluginSnapshotRunning: "Writing a heap snapshot…",
      pluginSnapshotDone: "Heap snapshot written to {path} ({bytes})",
      pluginSnapshotFailed: "Heap snapshot failed: {message}",
      pluginSnapshotDiff: "Compare the last two snapshots",
      pluginSnapshotDiffRunning: "Parsing both snapshots…",
      pluginSnapshotDiffNeedTwo: "Two snapshots are needed: take a heap snapshot twice first.",
      pluginSnapshotDiffDone: "Comparison complete: heap total {older} → {newer} ({delta}, {ms} ms)",
      pluginSnapshotDiffFailed: "Comparison failed: {message}",
      pluginSnapshotDiffUnavailable: "Comparison failed: {code}",
      pluginDiffTitle: "Difference between the last two heap snapshots (by constructor)",
      pluginDiffSummary: "{older} → {newer} · nodes {olderNodes} → {newerNodes} · {ms} ms",
      pluginDiffEmpty: "No comparable difference between the two snapshots",
      pluginDiffRow: "{name} · {older} → {newer} ({delta}) · {olderCount} → {newerCount} objects",
      pluginDiffFoot: "Only the snapshot summary (no edges) is read; negative means it shrank; only the last two snapshots are kept.",
      pluginHead: "plugin · allocated · share · growth · timers · listeners",
      pluginEmpty: "No plugin data yet",
      pluginRisk: { high: "likely leak", medium: "growing fast", low: "normal", unknown: "not enough data" },
      pluginNotSampled: "not sampled",
      pluginReason: { "bytes-growth": "byte growth", "handle-growth": "handle growth", "short-span": "short span", "not-enough-data": "too few windows" },
      pluginTotals: "window {bytes} · native {native} · process RSS {rss} · V8 heap {heap}",
      pluginCore: "DSH core {bytes}",
      pluginRadar: "Handle counts: {timers} timers · {listeners} listeners",
      pluginInventory: "{count} installed plugins found (versions resolved)",
      pluginAttributionOff: "Handle counts could not be attributed: {attributed} attributed, {unattributed} dropped.",
      pluginAdvice: "Reload just that plugin (disable and re-enable it in the plugin manager); restarting all of DSH is unnecessary.",
      pluginSites: "allocation sites · {name}",
      pluginGc: "Forced collection before sampling reclaimed {bytes} ({ms} ms), so growth only counts what actually survived.",
      pluginFoot: "Data lives in ~/.dsh/memory-watchdog/plugin-memory.json; a sample only counts objects allocated during its window that are still alive.",
      pluginReloads: "Reloads observed: {count}",
      pluginReload: "{name} · {time} · kept {delta} ({before} → {after})",
      pluginReloadOpen: "{name} · unload seen, waiting for it to come back so the bytes can be compared",
      pluginFirstSeen: "first registered {ms} after boot",
      pluginUptime: "Host has been up for {uptime}; the note under each plugin says when its first timer or listener was seen.",
      pluginFirstSeenNote: "This is the first visible registration, not an exact load cost.",
      bundle: "Download diagnostics",
      bundleBusy: "Packing…",
      bundleDone: "Downloaded the diagnostics bundle ({bytes}, {events} events).",
      bundleFailed: "Could not download the diagnostics bundle: {message}",
      bundleNote: "The bundle is one JSON file: status summary, recent events, trend, plugin records and the black box. Home directories are replaced with ~; heap snapshots and log text are not included.",
      signalsTitle: "Runtime signals",
      signalsLoop: "Event loop p99 {p99} ms · mean {mean} ms · max {max} ms",
      signalsLoopNone: "Event loop delay is still being collected",
      signalsHandles: "Active handles: {total} · change over the last minute {trend} · {types}",
      signalsHandlesNone: "No handle counts yet",
      signalsWarnings: "Process warnings: {total} · {names}",
      signalsWarningsNone: "No process warnings",
      signalsUncaught: "Uncaught exceptions: {total} (the process exited, so these come from the last one before the crash)",
      signalsFoot: "Handles are counted every 5 seconds; warnings and uncaught exceptions are counted only, never intercepted, so process behaviour is unchanged.",
      blackboxTitle: "Last 60 seconds before the previous exit",
      blackboxLine: "{time} · {pct} · RSS {rss} · heap {heap} · {state}",
      blackboxRenderer: "Renderer heap {renderer} (total {total})",
      blackboxNone: "No black box record from a previous run yet",
      capabilityHints: {
        platform: "Automatic restart needs 64-bit Windows, which this environment is not. Monitoring and warnings still run.",
        powershell: "System PowerShell was not found, so automatic restart is unavailable. Monitoring and warnings still run.",
        job: "The helper runs inside a Windows Job Object and measured that new processes cannot leave it, so automatic restart fails closed here; monitoring, attribution and the crash timeline keep running. If that job comes from the launcher (DSH started from a terminal or an agent), launching DSH from the taskbar / Explorer (or at logon) avoids it; if DSH creates the job itself, changing the launch path does not help.",
        generic: "The helper capability check failed, so automatic restart is disabled. Monitoring and warnings still run.",
      },
      copyDiagnostics: "Copy diagnostics",
      copyDone: "Diagnostics copied to the clipboard.",
      copyFailed: "Copy failed. Please screenshot the card or export the events instead.",
      exportEvents: "Export events JSON",
      exportDone: "The events were exported as a JSON file.",
      exportFailed: "Export failed: {message}",
      toast: {
        "pressure.normal": "Memory pressure is back to normal.",
        "pressure.warning": "Commit memory entered the warning range: {pct}{eta}.",
        "pressure.critical": "Commit memory entered the critical range: {pct}{eta}. If automatic restart is on, it will run after idle is confirmed.",
        "pressure.unknown": "Memory samples are unavailable; automatic restart is paused.",
        "action.waiting": "Memory is critical, but a task is running. Waiting for idle.",
        "action.waitingReminder": "Still waiting for idle: {reason}",
        "action.confirming": "Idle confirmed. Preparing to restart DSH Desktop.",
        "action.confirmationCanceled": "A new task appeared during the grace period; the confirmation was canceled.",
        "action.canceled.recovered": "Memory pressure recovered; the pending restart was canceled.",
        "action.canceled.disabled": "Automatic restart was turned off; the pending action was canceled.",
        "action.canceled.user": "The pending restart was canceled.",
        "action.canceled.capability": "Automatic restart is unavailable; canceled: {reason}",
        "restart.attempt": "Preparing to restart DSH Desktop…",
        "restart.handoff": "Handoff started. DSH Desktop is about to restart.",
        "restart.failed": "Restart failed: {reason}",
        "restart.succeeded": "DSH Desktop restarted (PID {newPid}).",
        "capability.available": "The automatic-restart capability check passed.",
        "capability.unavailable": "Automatic restart is unavailable: {reason}",
        "collector.failed": "Memory sampling failed: {message}",
        "collector.malformed": "Sampler output was malformed; the sampler was restarted: {message}",
        "collector.recovered": "Memory sampling recovered.",
        "settings.autoRestart.on": "Automatic restart is now on.",
        "settings.autoRestart.off": "Automatic restart is now off.",
        "settings.thresholds": "Thresholds updated: warning {warningPct}, critical {criticalPct}, {confirmSamples} samples, {cooldownMinutes} min cooldown, {restartGatePct} gate.",
        "settings.resume.on": "Crash resume is now on.",
        "settings.resume.off": "Crash resume is now off.",
        "settings.plugins": "Plugin memory settings were updated.",
        "settings.incidentSnapshot": "Incident snapshot settings were updated.",
        "settings.orphanScan": "Leftover-process auto-check settings were updated.",
        "settings.pressureBackoff": "Pressure backoff settings were updated.",
        "settings.groupWatch.on": "Program growth watch is now on.",
        "settings.groupWatch.off": "Program growth watch is now off.",
        "sampling.paused": "Commit pressure is critical: automatic plugin heap sampling is paused so the watchdog does not add pressure.",
        "sampling.resumed": "Pressure left the critical range: plugin heap sampling resumed and will catch up in about a minute.",
        "orphan.found": "Found {count} leftover DSH processes from a previous run (about {mb} of commit); end them one by one under “Leftover processes”.",
        "orphan.kill": "Ended leftover process {name} (PID {pid}, about {mb} MB of commit).",
        "orphan.kill.failed": "Could not end the leftover process: {message}",
        "attribution.resident-growing": "Growth watch: {name} (PID {pid}) added {deltaMb} MB within {spanMinutes} minutes and now holds {mb} MB.",
        "attribution.group-growing": "Growth watch: {name} ({count} processes) added {deltaMb} MB together within {spanMinutes} minutes and now holds {mb} MB.",
        "process.kill": "Ended {name} (PID {pid}, about {mb} MB of commit).",
        "process.killGroup": "Ended {killed} processes of {name} (about {mb} MB of commit).",
        "process.kill.failed": "Could not end the process: {message}",
        "action.skipped.external": "The commit pressure mostly comes from other software (DSH holds {sharePct}); this critical episode will not restart automatically.",
        "heap.near-limit": "The JS heap has been near its ceiling for several samples: {pct} ({heapUsedBytes} / {heapTotalBytes}). If it keeps growing, the process may die from the heap before the system commit limit.",
        "heap.external-growth": "Off-heap memory (Buffer/ArrayBuffer) is growing fast: about {rateMb}/hour, with external {externalBytes} and ArrayBuffers {arrayBuffersBytes}.",
      },
      toastFallback: "Memory Guard event: {code}",
      toastClose: "Dismiss",
      cancelInProgress: "Canceling…",
    };

    // Host dictionaries are flat maps of dotted keys; nested groups are only a
    // convenience for this file and must be flattened before registration.
    function flattenCopy(source, prefix, out) {
      const target = out || {};
      for (const key of Object.keys(source)) {
        const value = source[key];
        const path = prefix ? prefix + "." + key : key;
        if (value && typeof value === "object") flattenCopy(value, path, target);
        else target[path] = value;
      }
      return target;
    }

    const zhCopy = flattenCopy(zh, "");
    const enCopy = flattenCopy(en, "");

    const GIB = 1024 * 1024 * 1024;

    function formatBytes(value) {
      if (typeof value !== "number" || !Number.isFinite(value)) return "—";
      if (value >= GIB) return (value / GIB).toFixed(value >= 10 * GIB ? 1 : 2) + " GiB";
      if (value >= 1024 * 1024) return (value / (1024 * 1024)).toFixed(value >= 10 * 1024 * 1024 ? 0 : 1) + " MiB";
      if (value >= 1024) return (value / 1024).toFixed(value >= 10 * 1024 ? 0 : 1) + " KiB";
      return Math.round(value) + " B";
    }

    function formatPct(value) {
      if (typeof value !== "number" || !Number.isFinite(value)) return "—";
      return value.toFixed(1) + "%";
    }

    function formatAge(ms) {
      if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
      if (ms < 1000) return Math.max(0, Math.round(ms)) + " ms";
      if (ms < 60000) return (ms / 1000).toFixed(1) + " s";
      return Math.round(ms / 60000) + " min";
    }

    function formatDuration(ms) {
      if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
      const total = Math.ceil(ms / 1000);
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      if (hours > 0) return hours + "h " + minutes + "m";
      if (minutes > 0) return minutes + "m " + seconds + "s";
      return seconds + "s";
    }

    function formatTime(value) {
      const ms = typeof value === "number" && Number.isFinite(value) ? value : null;
      if (ms === null || ms <= 0) return "—";
      try {
        return new Date(ms).toLocaleString();
      } catch {
        return String(ms);
      }
    }

    function formatDay(value) {
      const ms = typeof value === "number" && Number.isFinite(value) ? value : null;
      if (ms === null || ms <= 0) return "—";
      try {
        const date = new Date(ms);
        return String(date.getMonth() + 1) + "/" + String(date.getDate());
      } catch {
        return String(ms);
      }
    }

    function interpolate(text, params) {
      if (typeof text !== "string") return "";
      if (params === null || typeof params !== "object") return text;
      return text.replace(/\{(\w+)\}/g, (match, key) =>
        Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match
      );
    }

    function safeT(t, key, params) {
      try {
        const value = typeof t === "function" ? t(key, params) : key;
        if (typeof value === "string" && value !== key) return value;
        return interpolate(key, params);
      } catch {
        return key;
      }
    }

    function gateKey(code) {
      if (typeof code !== "string") return "unknown";
      return code.indexOf("gate.") === 0 ? code.slice(5) : "unknown";
    }

    function adviceKey(code) {
      if (typeof code !== "string" || code.length === 0) return "unknown";
      return code.replace(/\./g, "-");
    }

    function labeled(t, prefix, code) {
      const key = prefix + "." + code;
      const text = safeT(t, key);
      return text === key ? String(code) : text;
    }

    // Pagefile entries reuse the older `advice.<code>` translations, which carry
    // the {suggestionMb}/{headroomMb} placeholders; every other entry has one
    // fixed sentence under `adviceTexts.<text>`.
    function adviceText(t, entry) {
      if (entry.source === "pagefile") {
        return safeT(t, "advice." + adviceKey(entry.code), entry.value || {});
      }
      return safeT(t, "adviceTexts." + String(entry.text || entry.key), entry.value || {});
    }

    function shortId(value) {
      const text = String(value || "");
      return text.length <= 8 ? text : text.slice(0, 8);
    }

    function formatMb(value) {
      if (typeof value !== "number" || !Number.isFinite(value)) return "—";
      if (value >= 1024) return (value / 1024).toFixed(value >= 10 * 1024 ? 1 : 2) + " GiB";
      return Math.round(value) + " MiB";
    }

    function buildDiagnostics(status) {
      if (status === null || typeof status !== "object") return "dsh-memory-watchdog: no status";
      const lines = [];
      const push = (label, value) => {
        if (value === undefined || value === null || value === "") return;
        lines.push(label + ": " + value);
      };
      const plugin = status.plugin || {};
      lines.push("dsh-memory-watchdog " + (plugin.version || "?"));
      push("startedAt", formatTime(plugin.startedAt));
      push("hostPid", plugin.hostPid);
      const platform = status.platform || {};
      push("platform", (platform.platform || "?") + " " + (platform.arch || "?") + " supported=" + String(platform.supported));
      if (platform.reason) push("platformReason", platform.reason);
      const pressure = status.pressure || {};
      push(
        "pressure",
        pressure.state + " " + formatPct(pressure.pct) +
          " used=" + formatBytes(pressure.commitUsed) +
          "/" + formatBytes(pressure.commitLimit) +
          " available=" + formatBytes(pressure.availableCommit)
      );
      if (pressure.stale === true) push("sampleAge", formatAge(pressure.sampleAgeMs) + " (stale)");
      const collector = status.collector || {};
      if (Number(collector.staleBlips) > 0)
        push("collectorLag", "max=" + formatAge(collector.maxDeliveryLagMs) + " recoveredBlips=" + collector.staleBlips);
      const eta = status.eta || null;
      if (eta !== null && typeof eta === "object") {
        push(
          "etaToCritical",
          eta.available === true
            ? (Number(eta.etaMinutes) < 1 ? "<1 min" : String(eta.etaMinutes) + " min") +
                " rate=" + formatMb(Number(eta.rateMbPerHour)) + "/h target=" + formatPct(eta.targetPct)
            : "unavailable: " + String(eta.reason || "unknown"),
        );
      }
      const groupWatch = status.groupWatch || {};
      const programGrowth = Array.isArray(groupWatch.alerts) ? groupWatch.alerts : [];
      if (programGrowth.length > 0) {
        push(
          "programGrowth",
          programGrowth
            .map((alert) => String(alert.name) + " x" + String(alert.count ?? "?") + " +" + formatBytes(alert.growthBytes))
            .join(", "),
        );
      }
      const thresholds = (status.config && status.config.thresholds) || {};
      push(
        "thresholds",
        "warning " + thresholds.warningPct + "% critical " + thresholds.criticalPct + "% avail " + thresholds.criticalAvailMb +
          " MiB confirm " + thresholds.confirmSamples + " cooldown " + thresholds.cooldownMinutes + " min gate " + thresholds.restartGatePct + "%"
      );
      const autoRestart = status.autoRestart || {};
      push("autoRestart", autoRestart.enabled === true ? "on" : "off");
      const capability = autoRestart.capability || {};
      push("capability", capability.state + (capability.reason ? " - " + capability.reason : ""));
      const gate = status.gate || {};
      push("gate", gate.code + " share=" + formatPct(gate.sharePct) + " need=" + gate.gatePct + "%");
      const health = status.health || null;
      if (health !== null && typeof health.score === "number") {
        // The number without its deductions is useless in a bug report, so the
        // components that actually cost points are always listed next to it.
        push("health", health.score + " " + (health.grade || "unknown"));
        const penalties = Array.isArray(health.penalties) ? health.penalties : [];
        for (const entry of penalties.slice(0, 6)) {
          push("health." + String(entry.key), "-" + entry.penalty + " of " + entry.weight + " value=" + String(entry.value ?? "—"));
        }
      } else {
        push("health", "unavailable");
      }
      const advice = status.advice || null;
      if (advice !== null && Array.isArray(advice.items)) {
        push(
          "adviceItems",
          advice.items.map((entry) => entry.key + "(" + entry.severity + "/" + entry.kind + ")").join(", ") || "none",
        );
        if (advice.truncated === true) push("adviceTruncated", "showing " + advice.items.length + " of " + advice.total);
      }
      const renderer = status.renderer || null;
      if (renderer !== null && typeof renderer === "object") {
        if (renderer.available === true) {
          push("rendererHeap", formatBytes(renderer.usedBytes) + " of limit " + formatBytes(renderer.limitBytes) + " age=" + formatAge(renderer.ageMs));
        } else {
          push("rendererHeap", "unavailable: " + String(renderer.reason || "unknown"));
        }
      }
      const minidumps = status.minidumps || null;
      if (minidumps !== null && typeof minidumps === "object") {
        if (minidumps.available === true) {
          const dumps = Array.isArray(minidumps.dumps) ? minidumps.dumps : [];
          push(
            "minidumps",
            dumps
              .map((dump) => String((dump.exception && dump.exception.label) || "MDMP") + " " + formatBytes(dump.bytes))
              .join(", ") || "none",
          );
        } else {
          push("minidumps", String(minidumps.reason || "unknown"));
        }
      }
      const report = status.report || null;
      if (report !== null && typeof report === "object") {
        push("incidentReport", report.available === true ? "available (" + String(report.dumps || 0) + " dumps)" : "unavailable: " + String(report.reason || "unknown"));
      }
      const attribution = status.attribution || {};
      if (attribution.ok === true) {
        push("dshCommit", formatBytes(attribution.dshBytes) + " of " + formatBytes(attribution.systemCommitUsed) + " (" + formatPct(attribution.sharePct) + ")");
        const programs = Array.isArray(attribution.groups)
          ? attribution.groups.slice(0, 5).map((group) => group.name + " x" + (Number(group.count) || 1) + " " + formatBytes(group.bytes))
          : [];
        if (programs.length > 0) push("top", programs.join(", "));
        const residents = status.residents || {};
        if (typeof residents.growMb === "number") push("growthThreshold", formatMb(residents.growMb) + " within " + formatDuration(residents.windowMs || 0));
        const alerts = Array.isArray(residents.alerts) ? residents.alerts.slice(0, 5).map((alert) => alert.name + " " + formatBytes(alert.bytes)) : [];
        if (alerts.length > 0) push("growing", alerts.join(", "));
      } else {
        push("attribution", "unavailable: " + (attribution.error || "unknown"));
      }
      const system = status.system || {};
      if (system.ok === true) {
        push("commit", formatBytes(system.commitUsed) + " / " + formatBytes(system.commitLimit) + " physical " + formatBytes(system.physicalTotal));
        const files = Array.isArray(system.pagefiles) ? system.pagefiles.map((file) => file.path + " " + formatMb(file.currentMb)) : [];
        push("pagefiles", files.length > 0 ? files.join(", ") : "none");
        push("kernelPools", "paged " + formatBytes(system.kernelPaged) + " nonpaged " + formatBytes(system.kernelNonpaged) + " cache " + formatBytes(system.systemCache));
        push("advice", (Array.isArray(system.advice) ? system.advice : []).map((entry) => entry.code).join(", "));
      } else {
        push("system", "unavailable: " + (system.error || "unknown"));
      }
      const unattributed = status.unattributed || null;
      if (unattributed !== null && typeof unattributed === "object") {
        push(
          "unattributed",
          unattributed.available === true
            ? "processes " + formatBytes(unattributed.processBytes) + " remainder " + formatBytes(unattributed.remainderBytes) +
                " (" + formatPct(unattributed.remainderPct) + ") verdict=" + String(unattributed.verdict || "other")
            : "unavailable: " + String(unattributed.reason || "unknown"),
        );
      }
      const crashes = status.crashes || {};
      if (crashes.ok === true) {
        push("crashes", crashes.crashCount + " dsh, " + crashes.eventCount + " system events in " + crashes.days + " days");
        for (const item of (Array.isArray(crashes.items) ? crashes.items.slice(0, 8) : [])) {
          lines.push("  " + formatTime(item.at) + " " + item.code);
        }
      } else {
        push("crashes", "unavailable: " + (crashes.error || "unknown"));
      }
      const resume = status.resume || {};
      push("resume", resume.enabled === true ? "on" : "off");
      if (resume.lastScan) push("resumeLastScan", "resumed " + resume.lastScan.resumed + " of " + resume.lastScan.candidates + " candidates");
      const ledger = Array.isArray(resume.ledger) ? resume.ledger.slice(0, 5).map((entry) => shortId(entry.sessionId) + " x" + entry.attempts) : [];
      if (ledger.length > 0) push("resumeLedger", ledger.join(", "));
      const plugins = status.plugins || {};
      if (plugins.enabled === true) {
        const sampling = plugins.sampling || {};
        const totals = plugins.totals || {};
        const radar = plugins.radar || {};
        const inventory = plugins.inventory || {};
        push(
          "plugins",
          "windows=" + (totals.windows ?? 0) + " windowBytes=" + formatBytes(totals.totalBytes) +
            " native=" + formatBytes(totals.nativeBytes) +
            " installed=" + (inventory.count ?? 0) +
            " attributed=" + ((radar.debug && radar.debug.attributed) ?? 0) +
            " dropped=" + ((radar.debug && radar.debug.unattributed) ?? 0) +
            " sampling=" + (sampling.enabled === true ? (sampling.minutes ?? 15) + "min/" + (sampling.windowSeconds ?? 20) + "s" : "off")
        );
        for (const entry of (Array.isArray(plugins.packages) ? plugins.packages.slice(0, 5) : [])) {
          push(
            "plugin." + (entry.name || entry.key || "unknown"),
            formatBytes(entry.bytes) + " " + (entry.level || "unknown") +
              (entry.growthBytesPerHour === null || entry.growthBytesPerHour === undefined ? "" : " " + formatBytes(entry.growthBytesPerHour) + "/h") +
              " timers=" + (entry.timers ?? 0) + " listeners=" + (entry.listeners ?? 0)
          );
        }
      } else {
        push("plugins", "off");
      }
      if (status.lastError) push("lastError", (status.lastError.source || "unknown") + ": " + (status.lastError.message || ""));
      return lines.join("\n");
    }

    async function copyToClipboard(text) {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {}
      try {
        if (typeof document === "undefined" || typeof document.createElement !== "function") return false;
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand ? document.execCommand("copy") : false;
        document.body.removeChild(area);
        return copied === true;
      } catch {
        return false;
      }
    }

    async function downloadEvents() {
      const response = await fetch(EVENTS_PATH, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const text = await response.text();
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dsh-memory-watchdog-events.json";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function postResumeScan() {
      const response = await fetch(RESUME_PATH, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: "{}",
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data };
    }

    async function postPluginCommand(path) {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: "{}",
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data };
    }

    // Reading `performance.memory` is a Chromium-only extension; when it is
    // missing the page reports that fact instead of pretending to have a zero.
    function rendererHeapReading() {
      let memory = null;
      try {
        memory = typeof performance !== "undefined" && performance !== null ? performance.memory : null;
      } catch {
        memory = null;
      }
      const usedBytes = Number(memory && memory.usedJSHeapSize);
      if (!Number.isFinite(usedBytes) || usedBytes <= 0) return { available: false };
      return {
        available: true,
        usedBytes,
        totalBytes: Number(memory.totalJSHeapSize) || null,
        limitBytes: Number(memory.jsHeapSizeLimit) || null,
      };
    }

    let lastRendererReportAt = 0;

    // P2 standard sampler interface. A client plugin registers a callback that
    // returns [{ name, usedBytes, at? }]; watchdog polls every 30s and posts to
    // the host, which aggregates the samples into plugin-memory.json's renderer
    // partition. Registration never throws into the plugin that calls it.
    const rendererSamplerCallbacks = new Set();
    function registerRendererSampler(callback) {
      if (typeof callback !== "function") return () => {};
      rendererSamplerCallbacks.add(callback);
      return () => rendererSamplerCallbacks.delete(callback);
    }
    let lastPluginSampleReportAt = 0;
    async function reportRendererSamplerSamples(force) {
      const now = Date.now();
      if (force !== true && now - lastPluginSampleReportAt < 30000) return null;
      if (rendererSamplerCallbacks.size === 0) return null;
      lastPluginSampleReportAt = now;
      const samples = [];
      for (const callback of rendererSamplerCallbacks) {
        try {
          const value = await callback();
          const list = Array.isArray(value) ? value : value && typeof value === "object" ? [value] : [];
          for (const entry of list) {
            if (!entry || typeof entry.name !== "string" || typeof entry.usedBytes !== "number") continue;
            samples.push({ name: entry.name, usedBytes: entry.usedBytes, at: entry.at || now });
          }
        } catch {
          // A broken plugin callback must never stall the sampler or the panel.
        }
      }
      if (samples.length === 0) return null;
      try {
        const response = await fetch(RENDERER_SAMPLES_PATH, {
          method: "POST",
          headers: { "content-type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ samples }),
        });
        return await response.json().catch(() => null);
      } catch {
        return null;
      }
    }
    // Expose on window for other client plugins in the same renderer realm.
    if (typeof window !== "undefined") {
      window.__dshMemoryWatchdogSampler = {
        register: registerRendererSampler,
        reportNow: () => reportRendererSamplerSamples(true),
      };
    }

    async function postRendererReport(force) {
      const now = Date.now();
      if (force !== true && now - lastRendererReportAt < 30000) return null;
      lastRendererReportAt = now;
      try {
        const response = await fetch(RENDERER_PATH, {
          method: "POST",
          headers: { "content-type": "application/json", Accept: "application/json" },
          body: JSON.stringify(rendererHeapReading()),
        });
        return await response.json().catch(() => null);
      } catch {
        // The panel reporting its own heap must never break the panel.
        return null;
      }
    }

    async function postMinidumpScan() {
      const response = await fetch(MINIDUMP_PATH, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: "{}",
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data, status: response.status };
    }

    async function postKill(body) {
      const response = await fetch(KILL_PATH, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data, status: response.status };
    }

    async function postOrphanScan() {
      const response = await fetch(ORPHANS_PATH, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: "{}",
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data, status: response.status };
    }

    async function postOrphanKill(pid) {
      const response = await fetch(ORPHAN_KILL_PATH, {
        method: "POST",
        headers: { "content-type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ pid }),
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok === true && data !== null && data.ok === true, data, status: response.status };
    }

    function filenameFromDisposition(value, fallback) {
      if (typeof value !== "string") return fallback;
      const match = /filename="([^"]+)"/i.exec(value);
      if (match === null) return fallback;
      const name = match[1].replace(/[\\/:*?"<>|]/g, "-");
      return name.length === 0 ? fallback : name;
    }

    // P0: download a single file from a pre-restart package. Download helper
    // failures are surfaced to the caller, never thrown into the panel render.
    async function downloadPreRestartFile(id, file) {
      const url = PRE_RESTART_FILE_PATH + "?id=" + encodeURIComponent(id) + "&file=" + encodeURIComponent(file);
      const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!response.ok) {
        let detail = "HTTP " + response.status;
        try {
          const parsed = await response.json();
          if (parsed && typeof parsed.error === "string") detail = parsed.error;
        } catch {}
        throw new Error(detail);
      }
      const text = await response.text();
      const blob = new Blob([text], { type: "application/json" });
      const url2 = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url2;
      anchor.download = filenameFromDisposition(response.headers.get("content-disposition"), file);
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url2), 1000);
      return { bytes: text.length };
    }

    async function downloadBundle() {
      const response = await fetch(BUNDLE_PATH, { headers: { Accept: "application/json" }, cache: "no-store" });
      const text = await response.text();
      if (!response.ok) {
        let detail = "HTTP " + response.status;
        try {
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed.error === "string") detail = parsed.error;
        } catch {}
        throw new Error(detail);
      }
      let events = 0;
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.events)) events = parsed.events.length;
      } catch {}
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filenameFromDisposition(
        response.headers.get("content-disposition"),
        "dsh-memory-watchdog-diagnostics.json",
      );
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { bytes: text.length, events };
    }

    async function downloadReport() {
      const response = await fetch(REPORT_PATH, { headers: { Accept: "text/markdown" }, cache: "no-store" });
      const text = await response.text();
      if (!response.ok) {
        let detail = "HTTP " + response.status;
        try {
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed.error === "string") detail = parsed.error;
        } catch {}
        throw new Error(detail);
      }
      const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filenameFromDisposition(response.headers.get("content-disposition"), "dsh-memory-watchdog-incident.md");
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { bytes: text.length, filename: anchor.download };
    }

    async function downloadHeapProfile() {
      const response = await fetch(PLUGINS_EXPORT_PATH, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const text = await response.text();
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dsh-memory-watchdog.heapprofile";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { bytes: text.length };
    }

    const STATE_COLORS = {
      normal: "var(--dsw-alias-state-success-primary, #1a7f37)",
      warning: "var(--dsw-alias-state-warn-primary, #b7791f)",
      critical: "var(--dsw-alias-state-error-primary, #c0392b)",
      unknown: "var(--dsw-alias-label-tertiary, #8b93a1)",
    };

    const POPOVER_EXIT_MS = 170;
    const MIN_REFRESH_FEEDBACK_MS = 600;
    const REFRESH_TIMEOUT_MS = 8000;
    const STYLE_ELEMENT_ID = "dsh-memory-watchdog-style";

    function ensureKeyframes() {
      if (typeof document === "undefined" || !document.head || !document.createElement) return;
      if (typeof document.getElementById === "function" && document.getElementById(STYLE_ELEMENT_ID)) return;
      const element = document.createElement("style");
      element.id = STYLE_ELEMENT_ID;
      element.textContent =
        "@keyframes dsh-mg-sweep{0%{transform:translateX(-110%)}100%{transform:translateX(320%)}}";
      document.head.appendChild(element);
    }

    function sleepMs(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    const poll = {
      status: null,
      error: null,
      updatedAt: 0,
      failures: 0,
      listeners: new Set(),
      timer: null,
      samplerTimer: null,
      inflight: false,
    };

    function notifyListeners() {
      for (const listener of poll.listeners) {
        try {
          listener();
        } catch {}
      }
    }

    async function fetchStatus(force) {
      if (poll.inflight && !force) return;
      poll.inflight = true;
      try {
        const response = await fetch(STATUS_PATH, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = await response.json();
        if (data === null || typeof data !== "object" || data.ok !== true) {
          throw new Error("invalid status payload");
        }
        poll.status = data;
        poll.error = null;
        poll.failures = 0;
      } catch (error) {
        poll.failures += 1;
        poll.error = error && error.message ? error.message : String(error);
      } finally {
        poll.updatedAt = Date.now();
        poll.inflight = false;
        notifyListeners();
      }
    }

    function ensurePolling() {
      if (poll.timer !== null) return;
      fetchStatus(true);
      poll.timer = setInterval(() => fetchStatus(false), POLL_MS);
      if (poll.timer && typeof poll.timer.unref === "function") poll.timer.unref();
      // P2: sample registered client plugins on the same poll lifecycle.
      poll.samplerTimer = setInterval(() => void reportRendererSamplerSamples(false), 30000);
      if (poll.samplerTimer && typeof poll.samplerTimer.unref === "function") poll.samplerTimer.unref();
    }

    function maybeStopPolling() {
      if (poll.listeners.size > 0 || poll.timer === null) return;
      clearInterval(poll.timer);
      poll.timer = null;
      if (poll.samplerTimer !== null) {
        clearInterval(poll.samplerTimer);
        poll.samplerTimer = null;
      }
    }

    function subscribe(listener) {
      poll.listeners.add(listener);
      ensurePolling();
      return () => {
        poll.listeners.delete(listener);
        maybeStopPolling();
      };
    }

    function useGuardStatus() {
      const [, setVersion] = useState(0);
      useEffect(() => {
        let active = true;
        const unsubscribe = subscribe(() => {
          if (active) setVersion((value) => value + 1);
        });
        return () => {
          active = false;
          unsubscribe();
        };
      }, []);
      return poll;
    }

    function pressureOf(status) {
      return status && status.pressure ? status.pressure : null;
    }

    function stateKey(status) {
      const pressure = pressureOf(status);
      const state = pressure && typeof pressure.state === "string" ? pressure.state : "unknown";
      return Object.prototype.hasOwnProperty.call(STATE_COLORS, state) ? state : "unknown";
    }

    function actionKey(status) {
      const state = status && status.action && typeof status.action.state === "string" ? status.action.state : "observing";
      return ["observing", "waiting", "confirming", "handoff", "cooldown"].includes(state) ? state : "observing";
    }

    function capabilityLine(t, status) {
      const autoRestart = (status && status.autoRestart) || {};
      const capability = autoRestart.capability || {};
      const platform = (status && status.platform) || {};
      const text =
        capability.state === "checking"
          ? safeT(t, "capabilityChecking")
          : capability.ok === true
            ? capability.escape === "breakaway" || capability.escape === "silent-breakaway"
              ? safeT(t, "capabilityOkEscape", { escape: capability.escape })
              : safeT(t, "capabilityOk")
            : safeT(t, "capabilityUnavailable", { reason: capability.reason || platform.reason || "unknown" });
      const hint =
        capability.ok !== true && typeof capability.hint === "string"
          ? labeled(t, "capabilityHints", capability.hint.replace(/^capability\.hint\./, ""))
          : null;
      return { text, hint };
    }

    function activityLine(t, status) {
      const activity = (status && status.activity) || {};
      if (activity.idle === true) return safeT(t, "activityIdle");
      if (activity.idle === false) return safeT(t, "activityBusy", { reason: activity.reason || "busy" });
      return safeT(t, "activityUnknown");
    }

    function noticeText(t, notice) {
      if (notice === null || typeof notice !== "object") return "";
      const code = typeof notice.code === "string" ? notice.code : "unknown";
      let dictKey = code;
      if (code.indexOf("settings.") === 0 && notice.params && typeof notice.params.enabled === "boolean") {
        dictKey = code + (notice.params.enabled === true ? ".on" : ".off");
      }
      const params = notice.params && typeof notice.params === "object" ? { ...notice.params } : {};
      for (const key of Object.keys(params)) {
        if (key === "pct" || /Pct$/.test(key)) {
          params[key] = formatPct(typeof params[key] === "number" ? params[key] : Number(params[key]));
        } else if (key === "mb" || key === "deltaMb" || /Mb$/.test(key)) {
          params[key] = formatMb(Number(params[key]) || 0);
        } else if (/Bytes$/.test(key)) {
          params[key] = formatBytes(Number(params[key]) || 0);
        } else if (key === "spanMinutes" || key === "ageMin") {
          params[key] = formatDuration((Number(params[key]) || 0) * 60000);
        }
      }
      // Warnings carry {eta} in their template, so the placeholder must always
      // resolve even when no projection is available this round.
      params.eta = "";
      if (Object.prototype.hasOwnProperty.call(params, "etaMinutes")) {
        const etaMinutes = Number(params.etaMinutes);
        if (Number.isFinite(etaMinutes) && etaMinutes > 0) {
          params.eta = safeT(t, "etaToast", { minutes: Math.max(1, Math.round(etaMinutes)) });
        }
      }
      if (Object.prototype.hasOwnProperty.call(params, "newPid") && (params.newPid === null || params.newPid === undefined)) {
        params.newPid = "—";
      }
      const lookup = "toast." + dictKey;
      let text = safeT(t, lookup, params);
      if (text === lookup) text = safeT(t, "toastFallback", { code });
      return text;
    }

    function severityStyle(severity) {
      if (severity === "critical") return { borderColor: STATE_COLORS.critical, color: STATE_COLORS.critical };
      if (severity === "error") return { borderColor: STATE_COLORS.critical, color: STATE_COLORS.critical };
      if (severity === "warn") return { borderColor: STATE_COLORS.warning, color: STATE_COLORS.warning };
      return { borderColor: "var(--dsw-alias-border-l2, #e5e7eb)", color: "var(--dsw-alias-label-primary, #1f2328)" };
    }

    function ToastStack(props) {
      const t = props.t;
      const [toasts, setToasts] = useState([]);
      const guard = useGuardStatus();
      const seenId = useRef(0);
      const timers = useRef(new Map());

      const dismissToast = (key) => {
        const timer = timers.current.get(key);
        if (timer !== undefined) {
          clearTimeout(timer);
          timers.current.delete(key);
        }
        setToasts((current) => current.filter((entry) => entry.key !== key));
      };

      useEffect(() => {
        const status = guard.status;
        if (status === null || !Array.isArray(status.notices) || status.notices.length === 0) return;
        const fresh = status.notices.filter((notice) => Number(notice.id) > seenId.current);
        if (fresh.length === 0) return;
        seenId.current = Math.max(...fresh.map((notice) => Number(notice.id) || 0));
        const items = fresh.map((notice) => ({
          key: String(notice.id) + "-" + String(notice.at) + "-" + String(notice.code),
          text: noticeText(t, notice),
          severity: notice.severity,
        }));
        setToasts((current) => current.concat(items).slice(-4));
        for (const item of items) {
          if (timers.current.has(item.key)) continue;
          const timer = setTimeout(() => {
            dismissToast(item.key);
          }, 8000);
          if (timer && typeof timer.unref === "function") timer.unref();
          timers.current.set(item.key, timer);
        }
      }, [guard.status, guard.updatedAt]);

      useEffect(
        () => () => {
          for (const timer of timers.current.values()) clearTimeout(timer);
          timers.current.clear();
        },
        []
      );

      if (toasts.length === 0) return null;
      return h(
        "div",
        { style: { position: "fixed", right: 16, bottom: 64, display: "flex", flexDirection: "column", gap: 8, zIndex: 2147483001, pointerEvents: "none", maxWidth: 360 } },
        toasts.map((item) =>
          h(
            "div",
            {
              key: item.key,
              role: "status",
              style: {
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                pointerEvents: "auto",
                background: "var(--dsw-alias-bg-layer-2, #ffffff)",
                border: "1px solid",
                borderRadius: "var(--dsw-radius-md, 8px)",
                boxShadow: "0 4px 16px rgba(0,0,0,0.16)",
                padding: "10px 12px",
                fontSize: 13,
                lineHeight: "20px",
                ...severityStyle(item.severity),
              },
            },
            h("span", { style: { flex: "1 1 auto", minWidth: 0, wordBreak: "break-word" } }, item.text),
            h(
              "button",
              {
                type: "button",
                "aria-label": safeT(t, "toastClose"),
                title: safeT(t, "toastClose"),
                onClick: () => dismissToast(item.key),
                style: {
                  flex: "0 0 auto",
                  border: "none",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                  font: "inherit",
                  fontSize: 16,
                  lineHeight: "16px",
                  padding: "0 2px",
                  opacity: 0.7,
                },
              },
              "×"
            )
          )
        )
      );
    }

    function PopoverRow(props) {
      return h(
        "div",
        { style: { fontSize: 12, lineHeight: "18px", color: props.color || "var(--dsw-alias-label-secondary, #5c6570)", wordBreak: "break-word" } },
        props.label ? h("strong", { style: { fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, props.label + ": ") : null,
        props.children
      );
    }

    function popoverButtonStyle(enabled) {
      return {
        font: "inherit",
        fontSize: 12,
        padding: "4px 10px",
        borderRadius: "var(--dsw-radius-md, 8px)",
        border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)",
        background: "transparent",
        color: enabled ? "var(--dsw-alias-label-primary, #1f2328)" : "var(--dsw-alias-label-dimmed, #b0b7c3)",
        cursor: enabled ? "pointer" : "default",
      };
    }

    function SummaryPopover(props) {
      ensureKeyframes();
      const t = props.t;
      const status = props.status;
      const guard = props.guard;
      const pressure = status.pressure || {};
      const eta = status.eta && typeof status.eta === "object" ? status.eta : null;
      const state = stateKey(status);
      const action = actionKey(status);
      const autoRestart = status.autoRestart || {};
      const attribution = status.attribution || {};
      const gate = status.gate || {};
      const cooldown = status.cooldown || {};
      const collector = status.collector || {};
      const plugins = status.plugins || {};
      const pluginEnabled = plugins.enabled === true;
      const pluginTotals = plugins.totals || {};
      const pluginRadar = plugins.radar || {};
      const pluginEntries = Array.isArray(plugins.packages) ? plugins.packages.slice(0, 5) : [];
      const pluginMaxBytes = pluginEntries.reduce((max, row) => Math.max(max, Number(row.bytes) || 0), 0);
      const pluginRiskColors = {
        high: STATE_COLORS.critical,
        medium: STATE_COLORS.warning,
        low: STATE_COLORS.normal,
        unknown: STATE_COLORS.unknown,
      };
      const capabilityInfo = capabilityLine(t, status);
      const actionDetail = action !== "observing" ? safeT(t, "actionDetail." + action) : null;
      const lastEvent = status.lastEvent && typeof status.lastEvent === "object" ? status.lastEvent : null;
      const lastError = status.lastError && typeof status.lastError === "object" ? status.lastError : null;
      const [shown, setShown] = useState(false);
      const [refreshing, setRefreshing] = useState(false);
      const alive = useRef(true);

      useEffect(() => {
        alive.current = true;
        return () => {
          alive.current = false;
        };
      }, []);

      useEffect(() => {
        if (props.open === false) {
          setShown(false);
          return undefined;
        }
        const timer = setTimeout(() => setShown(true), 0);
        return () => clearTimeout(timer);
      }, [props.open]);

      const onRefresh = async () => {
        if (refreshing) return;
        setRefreshing(true);
        try {
          await Promise.all([
            Promise.race([fetchStatus(true), sleepMs(REFRESH_TIMEOUT_MS)]),
            sleepMs(MIN_REFRESH_FEEDBACK_MS),
          ]);
        } finally {
          if (alive.current) setRefreshing(false);
        }
      };

      return h(
        "div",
        {
          ref: props.popoverRef,
          role: "dialog",
          "aria-label": safeT(t, "title"),
          style: {
            position: "fixed",
            right: 16,
            bottom: 44,
            zIndex: 2147483002,
            width: 360,
            maxWidth: "calc(100vw - 32px)",
            maxHeight: "min(70vh, 520px)",
            overflow: "hidden",
            background: "var(--dsw-alias-bg-layer-2, #ffffff)",
            border: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)",
            borderRadius: "var(--dsw-radius-lg, 12px)",
            boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
            padding: 0,
            display: "flex",
            flexDirection: "column",
            gap: 0,
            pointerEvents: "auto",
            userSelect: "text",
            opacity: shown === false ? 0 : 1,
            transform: shown === false ? "translateY(8px)" : "translateY(0)",
            transition: "opacity 140ms ease-out, transform 140ms ease-out",
          },
          "aria-busy": refreshing,
        },
        refreshing
          ? h(
              "div",
              {
                style: {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  height: 2,
                  overflow: "hidden",
                  borderRadius: "var(--dsw-radius-lg, 12px) var(--dsw-radius-lg, 12px) 0 0",
                  background: "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.14))",
                },
              },
              h("div", {
                style: {
                  width: "35%",
                  height: "100%",
                  background: STATE_COLORS.warning,
                  animation: "dsh-mg-sweep 900ms linear infinite",
                },
              })
            )
          : null,
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexWrap: "wrap",
              flex: "none",
              padding: "10px 12px 8px",
              borderBottom: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)",
            },
          },
          h("span", {
            style: { width: 8, height: 8, borderRadius: "50%", background: STATE_COLORS[state], display: "inline-block", flex: "none" },
          }),
          h("span", { style: { fontSize: 13, fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, safeT(t, "state." + state)),
          h("span", { style: { fontSize: 12 } }, safeT(t, "action." + action)),
          pressure.stale === true ? h("span", { style: { fontSize: 11, color: STATE_COLORS.warning } }, safeT(t, "stale")) : null,
          h("span", { style: { flex: "1 1 auto" } }),
          h(
            "button",
            {
              type: "button",
              disabled: refreshing,
              onClick: onRefresh,
              style: { ...popoverButtonStyle(!refreshing), minWidth: 64 },
            },
            refreshing ? safeT(t, "refreshing") : safeT(t, "refresh")
          ),
          h(
            "button",
            { type: "button", onClick: props.onCollapse, style: popoverButtonStyle(true) },
            safeT(t, "collapse")
          )
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              gap: 5,
              padding: "8px 12px 10px",
              overflowY: "auto",
              flex: "1 1 auto",
              minHeight: 0,
            },
          },
        guard.error !== null ? h(PopoverRow, { color: STATE_COLORS.critical }, safeT(t, "offline", { message: guard.error })) : null,
        h(
          PopoverRow,
          { label: safeT(t, "pct") },
          formatPct(pressure.pct) +
            " · " +
            formatBytes(pressure.commitUsed) +
            " / " +
            formatBytes(pressure.commitLimit) +
            " · " +
            safeT(t, "available") +
            " " +
            formatBytes(pressure.availableCommit)
        ),
        Number(collector.staleBlips) > 0
          ? h(
              PopoverRow,
              { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
              safeT(t, "staleBlips", { count: collector.staleBlips, lag: formatAge(collector.maxDeliveryLagMs) })
            )
          : null,
        eta !== null && eta.available === true
          ? h(
              PopoverRow,
              { label: safeT(t, "etaLabel") },
              eta.etaMs !== null && eta.etaMs < 60000
                ? safeT(t, "etaSoon")
                : safeT(t, "etaLine", { duration: formatDuration(eta.etaMs), pct: formatPct(eta.targetPct) })
            )
          : null,
        actionDetail ? h(PopoverRow, null, actionDetail) : null,
        cooldown.active === true ? h(PopoverRow, { label: safeT(t, "cooldownLabel") }, formatDuration(cooldown.remainingMs)) : null,
        h(PopoverRow, { label: safeT(t, "capabilityLabel") }, capabilityInfo.text),
        capabilityInfo.hint ? h(PopoverRow, { color: STATE_COLORS.warning }, capabilityInfo.hint) : null,
        h(PopoverRow, { label: safeT(t, "activityLabel") }, activityLine(t, status)),
        h(PopoverRow, null, safeT(t, autoRestart.enabled === true ? "enabledOn" : "enabledOff")),
        lastEvent
          ? h(PopoverRow, null, safeT(t, "lastEvent", { kind: lastEvent.kind || "unknown", time: formatTime(lastEvent.at) }))
          : null,
        lastError
          ? h(PopoverRow, { color: STATE_COLORS.critical }, safeT(t, "lastError", { source: lastError.source || "unknown", message: lastError.message || "" }))
          : null,
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 5, borderTop: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)", paddingTop: 8, marginTop: 3 } },
          attribution.ok === true
            ? h(
                PopoverRow,
                null,
                safeT(t, "attributionSummary", {
                  count: attribution.dshCount ?? "—",
                  bytes: formatBytes(attribution.dshBytes),
                  share: formatPct(attribution.sharePct),
                }) + safeT(t, "attributionAge", { age: formatAge(attribution.ageMs) })
              )
            : h(PopoverRow, { color: STATE_COLORS.warning }, safeT(t, "attributionNone", { error: attribution.error || "unknown" })),
          h(
            PopoverRow,
            { label: safeT(t, "gateLabel") },
            safeT(t, "gate." + gateKey(gate.code), { share: formatPct(gate.sharePct), gate: formatPct(gate.gatePct) })
          ),
          h(AttributionGroups, { t, attribution, limit: 3, expandable: true })
        ),
        pluginEnabled
          ? h(PopoverRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginHead"))
          : null,
        pluginEnabled
          ? h(
              PopoverRow,
              null,
              safeT(t, "pluginTotals", {
                bytes: formatBytes(pluginTotals.totalBytes),
                native: formatBytes(pluginTotals.nativeBytes),
                rss: formatBytes(pluginTotals.rss),
                heap: formatBytes(pluginTotals.heapUsed),
              })
            )
          : null,
        pluginEnabled
          ? h(
              PopoverRow,
              { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
              safeT(t, "pluginRadar", {
                timers: (pluginRadar.totals && pluginRadar.totals.timers) || 0,
                listeners: (pluginRadar.totals && pluginRadar.totals.listeners) || 0,
              })
            )
          : null,
        pluginEnabled
          ? pluginEntries.slice(0, 5).map((row, index) =>
              h(ShareRow, {
                key: "plugin-" + String(row.key || index),
                label: row.name || row.key || "unknown",
                size: Number(row.bytes) > 0 ? formatBytes(row.bytes) : Number(row.samples) > 0 ? formatBytes(0) : "—",
                share: Number.isFinite(row.share) ? formatPct(row.share) : "—",
                pct: pluginMaxBytes > 0 ? ((Number(row.bytes) || 0) / pluginMaxBytes) * 100 : 0,
                color: pluginRiskColors[row.level] || STATE_COLORS.unknown,
                highlight: row.level === "high",
                tag: Number(row.samples) > 0 ? safeT(t, "pluginRisk." + (row.level || "unknown")) : safeT(t, "pluginNotSampled"),
              })
            )
          : null,
        pluginEnabled && pluginEntries.some((row) => row.level === "high")
          ? h(PopoverRow, { color: STATE_COLORS.critical }, safeT(t, "pluginAdvice"))
          : null
        )
      );
    }

    function GuardOverlay(props) {
      const t = props.t;
      const guard = useGuardStatus();
      const [open, setOpen] = useState(false);
      const [render, setRender] = useState(false);
      const pillRef = useRef(null);
      const popoverRef = useRef(null);
      const closeTimer = useRef(null);

      const showPopover = () => {
        if (closeTimer.current !== null) {
          clearTimeout(closeTimer.current);
          closeTimer.current = null;
        }
        setRender(true);
        setOpen(true);
      };

      const hidePopover = () => {
        setOpen(false);
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => {
          closeTimer.current = null;
          setRender(false);
        }, POPOVER_EXIT_MS);
      };

      useEffect(
        () => () => {
          if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        },
        []
      );

      useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (event) => {
          if (event.key === "Escape") hidePopover();
        };
        const onMouseDown = (event) => {
          const target = event.target;
          if (popoverRef.current && popoverRef.current.contains(target)) return;
          if (pillRef.current && pillRef.current.contains(target)) return;
          hidePopover();
        };
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("mousedown", onMouseDown);
        return () => {
          document.removeEventListener("keydown", onKeyDown);
          document.removeEventListener("mousedown", onMouseDown);
        };
      }, [open]);

      if (guard.status === null && guard.error === null) return h(ToastStack, { t });
      const offline = guard.status === null || guard.error !== null;
      const state = stateKey(guard.status);
      const action = actionKey(guard.status);
      const pressure = pressureOf(guard.status);
      const pct = pressure ? formatPct(pressure.pct) : "";
      const eta = guard.status && guard.status.eta && typeof guard.status.eta === "object" ? guard.status.eta : null;
      // The pill is always on screen, so it only carries the ETA when the line
      // is close; farther projections stay in the popover and the card.
      const etaOnPill =
        eta !== null && eta.available === true && (eta.etaMs === null || Number(eta.etaMs) <= 2 * 60 * 60 * 1000);
      const etaText =
        !offline && etaOnPill && state !== "critical"
          ? " · " +
            (eta.etaMs !== null && eta.etaMs < 60000
              ? safeT(t, "etaSoon")
              : safeT(t, "etaPill", { duration: formatDuration(eta.etaMs) }))
          : "";
      const label = offline
        ? safeT(t, "title")
        : safeT(t, "title") + " · " + pct + " " + safeT(t, "state." + state) + etaText + (action !== "observing" ? " · " + safeT(t, "action." + action) : "");
      return h(
        react.Fragment,
        null,
        h(ToastStack, { t }),
        render && !offline ? h(SummaryPopover, { t, status: guard.status, guard, popoverRef, open, onCollapse: hidePopover }) : null,
        h(
          "div",
          {
            ref: pillRef,
            role: offline ? undefined : "button",
            tabIndex: offline ? undefined : 0,
            "aria-expanded": offline ? undefined : open,
            title: offline ? safeT(t, "offline", { message: guard.error || "n/a" }) : label,
            onClick: offline ? undefined : () => (open ? hidePopover() : showPopover()),
            onKeyDown: offline
              ? undefined
              : (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (open) hidePopover();
                    else showPopover();
                  }
                },
            style: {
              position: "fixed",
              right: 16,
              bottom: 16,
              zIndex: 2147483000,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 999,
              border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)",
              background: "var(--dsw-alias-bg-layer-2, #ffffff)",
              color: "var(--dsw-alias-label-secondary, #5c6570)",
              fontSize: 11,
              lineHeight: "16px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.10)",
              opacity: offline ? 0.7 : 1,
              pointerEvents: offline ? "none" : "auto",
              cursor: offline ? "default" : "pointer",
              userSelect: "none",
            },
          },
          h("span", {
            style: {
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: offline ? STATE_COLORS.unknown : STATE_COLORS[state],
              display: "inline-block",
            },
          }),
          offline ? safeT(t, "title") : pct + " · " + safeT(t, "state." + state) + etaText + (open ? " ▴" : " ▾")
        )
      );
    }

    function Metric(props) {
      return h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 2, minWidth: 0 } },
        h("div", { style: { color: "var(--dsw-alias-label-tertiary, #8b93a1)", fontSize: 11, lineHeight: "16px" } }, props.label),
        h("div", { style: { color: "var(--dsw-alias-label-primary, #1f2328)", fontSize: 13, lineHeight: "20px", fontVariantNumeric: "tabular-nums", wordBreak: "break-all" } }, props.value)
      );
    }

    function Section(props) {
      return h(
        "div",
        { style: { display: props.hidden ? "none" : "flex", flexDirection: "column", gap: 6, paddingTop: props.hidden ? 0 : 10, borderTop: props.hidden ? "none" : "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)" } },
        h("div", { style: { fontSize: 12, fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, props.title),
        props.children
      );
    }

    function TextRow(props) {
      return h(
        "div",
        { style: { fontSize: 11, lineHeight: "17px", color: props.color || "var(--dsw-alias-label-secondary, #5c6570)", wordBreak: "break-word" } },
        props.children
      );
    }

    function ShareRow(props) {
      const width = Math.max(0, Math.min(100, typeof props.pct === "number" ? props.pct : 0));
      return h(
        "div",
        { style: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 76px 62px", gap: 8, alignItems: "center", fontSize: 11, lineHeight: "16px" } },
        h(
          "div",
          { style: { minWidth: 0 } },
          h(
            "div",
            { style: { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--dsw-alias-label-secondary, #5c6570)" } },
            props.label,
            props.highlight
              ? h(
                  "span",
                  { style: { marginLeft: 6, padding: "0 4px", borderRadius: 3, background: STATE_COLORS.normal, color: "#ffffff", fontSize: 10 } },
                  props.tag
                )
              : null
          ),
          h(
            "div",
            { style: { marginTop: 3, height: 4, borderRadius: 2, background: "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.14))", overflow: "hidden" } },
            h("div", { style: { height: "100%", width: width + "%", background: props.color } })
          ),
          props.note
            ? h(
                "div",
                { style: { marginTop: 2, fontSize: 10, lineHeight: "14px", color: "var(--dsw-alias-label-tertiary, #8b93a1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                props.note
              )
            : null
        ),
        h("div", { style: { textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--dsw-alias-label-secondary, #5c6570)" } }, props.size),
        h("div", { style: { textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, props.share)
      );
    }

    function AttributionGroups(props) {
      const t = props.t;
      const attribution = props.attribution || {};
      const [openName, setOpenName] = useState(null);
      const [kill, setKill] = useState(null);
      const groups = (Array.isArray(attribution.groups) ? attribution.groups : []).slice(0, props.limit);
      if (groups.length === 0) return null;
      const details = new Map((Array.isArray(attribution.top) ? attribution.top : []).map((row) => [row.pid, row]));
      const systemCommit = Number(attribution.systemCommitUsed) > 0 ? Number(attribution.systemCommitUsed) : null;
      const maxBytes = groups.reduce((max, row) => Math.max(max, Number(row.bytes) || 0), 0);
      const killButtonStyle = (emphasis) => ({
        flex: "0 0 auto",
        border: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)",
        background: "transparent",
        color: emphasis ? STATE_COLORS.critical : "var(--dsw-alias-label-secondary, #5c6570)",
        borderRadius: 4,
        padding: "0 6px",
        fontSize: 10,
        lineHeight: "16px",
        cursor: "pointer",
      });
      const killErrorText = (result) => {
        const data = result && result.data ? result.data : {};
        switch (data.code) {
          case "dsh-process":
            return safeT(t, "killDsh");
          case "protected-process":
            return safeT(t, "killProtected");
          case "stale-attribution":
          case "no-attribution":
          case "unknown-pid":
            return safeT(t, "killStale");
          case "unknown-name":
            return safeT(t, "killGroupUnknown");
          case "group-truncated":
            return safeT(t, "killGroupTruncated");
          case "not-found":
            return safeT(t, "killGone");
          case "name-mismatch":
            return safeT(t, "killReused");
          default:
            return safeT(t, "killUnavailable", { message: String(data.error || data.code || "unknown") });
        }
      };
      const runKill = async (body, key) => {
        setKill({ key, phase: "busy" });
        try {
          const result = await postKill(body);
          if (result.ok) {
            setKill({ key, phase: "done", data: result.data });
            await fetchStatus(true).catch(() => null);
          } else {
            setKill({ key, phase: "error", message: killErrorText(result) });
          }
        } catch (error) {
          setKill({ key, phase: "error", message: safeT(t, "killUnavailable", { message: String((error && error.message) || error) }) });
        }
      };
      const phaseFor = (key) => (kill && kill.key === key ? kill.phase : null);
      const memberLine = (member, showKill) => {
        const detail = details.get(member.pid);
        const parts = ["PID " + String(member.pid ?? "?"), formatBytes(member.bytes)];
        if (detail && typeof detail.ageMin === "number") parts.push(formatDuration(detail.ageMin * 60000));
        if (detail && detail.exePath) parts.push(detail.exePath);
        const isDsh = member.dsh === true || (detail && detail.dsh === true);
        const key = "p" + member.pid;
        const phase = phaseFor(key);
        const controls = isDsh
          ? h("span", { style: { flex: "0 0 auto", fontSize: 10, color: "var(--dsw-alias-label-tertiary, #8b93a1)", whiteSpace: "nowrap" } }, safeT(t, "killDsh"))
          : phase === "confirm"
            ? h(
                "span",
                { style: { display: "flex", gap: 4, alignItems: "center", flex: "0 0 auto" } },
                h("span", { style: { fontSize: 10, color: STATE_COLORS.warning, whiteSpace: "nowrap" } }, safeT(t, "killConfirm")),
                h("button", { type: "button", onClick: () => runKill({ pid: member.pid }, key), style: killButtonStyle(true) }, safeT(t, "killConfirmYes")),
                h("button", { type: "button", onClick: () => setKill(null), style: killButtonStyle(false) }, safeT(t, "killConfirmNo"))
              )
            : phase === "busy"
              ? h("span", { style: { flex: "0 0 auto", fontSize: 10, color: "var(--dsw-alias-label-tertiary, #8b93a1)", whiteSpace: "nowrap" } }, safeT(t, "killBusy"))
              : phase === "done"
                ? h("span", { style: { flex: "0 0 auto", fontSize: 10, color: STATE_COLORS.normal, whiteSpace: "nowrap" } }, safeT(t, "killDone", { pid: member.pid }))
                : phase === "error"
                  ? h("span", { style: { flex: "0 1 auto", fontSize: 10, color: STATE_COLORS.critical } }, kill.message)
                  : h("button", { type: "button", onClick: () => setKill({ key, phase: "confirm" }), style: killButtonStyle(false) }, safeT(t, "killAction"));
        return h(
          "div",
          {
            key: String(member.pid),
            style: { display: "flex", alignItems: "center", gap: 6, fontSize: 11, lineHeight: "17px", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
          },
          h("span", { style: { flex: "1 1 auto", minWidth: 0, wordBreak: "break-word" } }, parts.join(" · ")),
          props.expandable === true && showKill ? controls : null
        );
      };
      const groupControl = (group, count) => {
        const name = group.name;
        const key = "g" + name;
        const phase = phaseFor(key);
        const align = { marginLeft: "auto", display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" };
        if (group.dsh === true) {
          return h("span", { style: { ...align, fontSize: 10, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "killDsh"));
        }
        if (phase === "confirm") {
          return h(
            "span",
            { style: align },
            h("span", { style: { fontSize: 10, color: STATE_COLORS.warning } }, safeT(t, "killGroupConfirm", { name: name || "unknown", count })),
            h("button", { type: "button", onClick: () => runKill({ name }, key), style: killButtonStyle(true) }, safeT(t, "killGroupYes")),
            h("button", { type: "button", onClick: () => setKill(null), style: killButtonStyle(false) }, safeT(t, "killConfirmNo"))
          );
        }
        if (phase === "busy") {
          return h("span", { style: { ...align, fontSize: 10, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "killBusy"));
        }
        if (phase === "done") {
          const data = (kill && kill.data) || {};
          return h(
            "span",
            { style: { ...align, fontSize: 10, color: STATE_COLORS.normal } },
            safeT(t, "killGroupDone", { name: name || "unknown", killed: Number(data.killed) || 0, count })
          );
        }
        if (phase === "error") {
          return h("span", { style: { ...align, fontSize: 10, color: STATE_COLORS.critical } }, kill.message);
        }
        return h(
          "span",
          { style: align },
          h("button", { type: "button", onClick: () => setKill({ key, phase: "confirm" }), style: killButtonStyle(false) }, safeT(t, "killAction"))
        );
      };
      return (
        h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 5 } },
        h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "attributionGroupLabel")),
        groups.map((group, groupIndex) => {
          const members = Array.isArray(group.members) ? group.members : [];
          const count = Number(group.count) || members.length || 1;
          const open = openName === group.name;
          const notes = [];
          if (Number(group.dshBytes) > 0 && Number(group.dshBytes) < Number(group.bytes)) notes.push(safeT(t, "attributionGroupDshPart", { bytes: formatBytes(group.dshBytes) }));
          if (members.length < count) notes.push(safeT(t, "attributionGroupTruncated", { shown: members.length }));
          return h(
            "div",
            { key: String(group.name ?? groupIndex), style: { display: "flex", flexDirection: "column", gap: 3 } },
            h(ShareRow, {
              label: (group.name || "unknown") + " ×" + count,
              size: formatBytes(group.bytes),
              share: systemCommit === null ? "—" : formatPct(((Number(group.bytes) || 0) / systemCommit) * 100),
              pct: maxBytes > 0 ? ((Number(group.bytes) || 0) / maxBytes) * 100 : 0,
              color: group.dsh === true ? STATE_COLORS.warning : STATE_COLORS.unknown,
              highlight: group.dsh === true,
              tag: safeT(t, "attributionDshTag"),
              note: notes.length > 0 ? notes.join(" · ") : null,
            }),
            props.expandable === true
              ? h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
                  count > 1
                    ? h(
                        "button",
                        {
                          type: "button",
                          onClick: () => setOpenName(open ? null : group.name),
                          style: { border: "none", background: "transparent", padding: 0, fontSize: 10, cursor: "pointer", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                        },
                        safeT(t, "attributionGroupMembers", { count })
                      )
                    : null,
                  groupControl(group, count)
                )
              : null,
            props.expandable === true && (open || count === 1)
              ? members.map((member) => memberLine(member, count > 1))
              : null
          );
        }),
        props.expandable === true
          ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "attributionGroupNote"))
          : null,
        props.expandable === true
          ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "killNote"))
          : null
        )
      );
    }

    function Disclosure(props) {
      const t = props.t;
      const gate = typeof props.gatePct === "number" ? props.gatePct + "%" : "20%";
      return h(
        "div",
        { style: { margin: "0 16px 14px", padding: "10px 12px", borderRadius: "var(--dsw-radius-md, 8px)", background: "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.06))", fontSize: 12, lineHeight: "19px", color: "var(--dsw-alias-label-secondary, #5c6570)", display: "flex", flexDirection: "column", gap: 4 } },
        h("div", { style: { fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, safeT(t, "disclosureTitle")),
        h("ul", { style: { margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3 } },
          h("li", null, safeT(t, "disclosure1")),
          h("li", null, safeT(t, "disclosure2")),
          h("li", null, safeT(t, "disclosure3")),
          h("li", null, safeT(t, "disclosure4")),
          h("li", null, safeT(t, "disclosure5")),
          h("li", null, safeT(t, "disclosure6", { gate })),
          h("li", null, safeT(t, "disclosure7")),
          h("li", null, safeT(t, "disclosureQuit"))
        ),
        h("div", null, safeT(t, "external")),
        h("div", { style: { color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "footnote"))
      );
    }

    function GuardCard(props) {
      const t = props.t;
      const guard = useGuardStatus();
      const [cancelState, setCancelState] = useState({ busy: false, message: null });
      const [busy, setBusy] = useState({ kind: null, message: null });
      const [pluginBusy, setPluginBusy] = useState({ kind: null, message: null });
      const [pluginDiff, setPluginDiff] = useState(null);
      const [bundleBusy, setBundleBusy] = useState(false);
      const [bundleMessage, setBundleMessage] = useState(null);
      const [minidumpBusy, setMinidumpBusy] = useState(false);
      const [minidumpMessage, setMinidumpMessage] = useState(null);
      const [reportBusy, setReportBusy] = useState(false);
      const [reportMessage, setReportMessage] = useState(null);
      const [orphanBusy, setOrphanBusy] = useState(false);
      const [orphanMessage, setOrphanMessage] = useState(null);
      const [orphanKill, setOrphanKill] = useState(null);
      const [preRestartBusy, setPreRestartBusy] = useState(null);
      const [preRestartMessage, setPreRestartMessage] = useState(null);
      const [chartRange, setChartRange] = useState("24h");
      const [tab, setTab] = useState("overview");
      useEffect(() => {
        // Report once per mount so the host has a renderer figure shortly after
        // the panel opens. This posts a number outward; it never reads anything.
        void postRendererReport(true);
      }, []);
      const status = guard.status;
      const offline = guard.error !== null && status === null;

      if (status === null) {
        return h(
          "div",
          { style: { border: "0.5px solid var(--dsw-alias-settings-card-stroke, #e5e7eb)", borderRadius: "var(--dsw-radius-lg, 12px)", maxWidth: 720 } },
          h(
            "div",
            { style: { padding: props.hideTitle ? "10px 16px" : "14px 16px 10px", display: "flex", flexDirection: "column", gap: 4 } },
            props.hideTitle ? null : h("div", { style: { fontSize: 15, fontWeight: 600 } }, safeT(t, "title")),
            props.hideTitle ? null : h("div", { style: { fontSize: 13, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "subtitle")),
            h("div", { style: { marginTop: 2, fontSize: 13, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, offline ? safeT(t, "offline", { message: guard.error }) : safeT(t, "loading"))
          ),
          h(Disclosure, { t })
        );
      }

      const pressure = pressureOf(status) || {};
      const state = stateKey(status);
      const action = actionKey(status);
      const autoRestart = status.autoRestart || {};
      const capability = autoRestart.capability || {};
      const cooldown = status.cooldown || {};
      const activity = status.activity || {};
      const collector = status.collector || {};
      const plugin = status.plugin || {};
      const platform = status.platform || {};
      const thresholds = (status.config && status.config.thresholds) || {};
      const attribution = status.attribution || {};
      const gate = status.gate || {};
      const system = status.system || {};
      const crashes = status.crashes || {};
      const history = Array.isArray(status.history) ? status.history : [];
      const resume = status.resume || {};
      const resumeEnabled = resume.enabled === true;
      const pagefiles = Array.isArray(system.pagefiles) ? system.pagefiles : [];
      const crashItems = Array.isArray(crashes.items) ? crashes.items.slice(0, 8) : [];
      const historyItems = history.slice(0, 6);
      const trend = status.trend || {};
      const trendDays = Number.isFinite(trend.days) ? trend.days : 14;
      const trendDaily = Array.isArray(trend.daily) ? trend.daily.slice(-trendDays) : [];
      const trendSamples = Number.isFinite(trend.sampleCount) ? trend.sampleCount : 0;
      const trendMax = trendDaily.reduce((max, row) => (typeof row.max === "number" && row.max > max ? row.max : max), 0);
      const trendRows = trendDaily.slice(-7);
      const resumeLedger = Array.isArray(resume.ledger) ? resume.ledger.slice(0, 5) : [];
      const plugins = status.plugins || {};
      const pluginEnabled = plugins.enabled === true;
      const pluginInspector = plugins.inspector === true;
      const pluginSampling = plugins.sampling || {};
      const pluginTotals = plugins.totals || {};
      const pluginRadar = plugins.radar || {};
      const pluginInventory = plugins.inventory || {};
      const pluginDebug = pluginRadar.debug || {};
      const pluginAttributionBroken =
        (Number(pluginDebug.attributed) || 0) === 0 && (Number(pluginDebug.unattributed) || 0) > 0;
      const pluginEntries = Array.isArray(plugins.packages) ? plugins.packages.slice(0, 8) : [];
      const pluginMaxBytes = pluginEntries.reduce((max, row) => Math.max(max, Number(row.bytes) || 0), 0);
      const pluginWindowSeconds = Number(pluginSampling.windowSeconds) || 20;
      const pluginGc = pluginSampling.lastGc || {};
      const pluginCost = pluginSampling.lastCost || {};
      const pluginCostGrowthMb =
        typeof pluginCost.commitGrowthBytes === "number" ? pluginCost.commitGrowthBytes / (1024 * 1024) : null;
      const pluginCostCommit =
        pluginCostGrowthMb === null
          ? safeT(t, "pluginCostNoCommit")
          : (pluginCostGrowthMb >= 0 ? "+" : "−") + formatMb(Math.abs(pluginCostGrowthMb));
      const pluginReloads = Array.isArray(plugins.reloads) ? plugins.reloads.slice(0, 3) : [];
      const pluginReloadCount = Array.isArray(plugins.reloads) ? plugins.reloads.length : 0;
      const pluginOpenReloads = Array.isArray(plugins.openReloads) ? plugins.openReloads.slice(0, 3) : [];
      const signals = status.signals || {};
      const signalWarnings = signals.warnings || {};
      const signalUncaught = signals.uncaught || {};
      const signalHandles = signals.handles || {};
      const signalLoop = signals.loop || {};
      const signalWarningNames = Array.isArray(signalWarnings.byName) ? signalWarnings.byName.slice(0, 3) : [];
      const signalHandleTypes = Array.isArray(signalHandles.byType) ? signalHandles.byType.slice(0, 4) : [];
      const blackbox = status.blackbox || {};
      const blackboxPrevious = blackbox.previous || null;
      const blackboxSamples = blackboxPrevious && Array.isArray(blackboxPrevious.samples) ? blackboxPrevious.samples.slice(-6) : [];
      const pluginRiskColors = {
        high: STATE_COLORS.critical,
        medium: STATE_COLORS.warning,
        low: STATE_COLORS.normal,
        unknown: STATE_COLORS.unknown,
      };
      const residents = status.residents || {};
      const residentAlerts = Array.isArray(residents.alerts) ? residents.alerts.slice(-3) : [];
      const groupWatch = status.groupWatch && typeof status.groupWatch === "object" ? status.groupWatch : {};
      const groupAlerts = Array.isArray(groupWatch.alerts) ? groupWatch.alerts.slice(-3) : [];
      const eta = status.eta && typeof status.eta === "object" ? status.eta : null;
      const health = status.health && typeof status.health.score === "number" ? status.health : null;
      const healthComponents = health !== null && Array.isArray(health.components) ? health.components : [];
      const healthPenalties = health !== null && Array.isArray(health.penalties) ? health.penalties : [];
      const adviceData = status.advice && Array.isArray(status.advice.items) ? status.advice : null;
      const adviceItems = adviceData !== null ? adviceData.items : [];
      const renderer = status.renderer && typeof status.renderer === "object" ? status.renderer : null;
      // P1–P4 status additions. Each degrades to a clear "no data" state.
      const projection = status.projection && typeof status.projection === "object" ? status.projection : null;
      const leakSuspects = status.leakSuspects && typeof status.leakSuspects === "object" ? status.leakSuspects : null;
      const preRestart = status.preRestart && typeof status.preRestart === "object" ? status.preRestart : null;
      const autoActions = status.autoActions && typeof status.autoActions === "object" ? status.autoActions : null;
      const rendererSamples = status.rendererSamples && typeof status.rendererSamples === "object" ? status.rendererSamples : null;
      const minidumps = status.minidumps && typeof status.minidumps === "object" ? status.minidumps : null;
      const minidumpDumps = minidumps !== null && Array.isArray(minidumps.dumps) ? minidumps.dumps : [];
      const report = status.report && typeof status.report === "object" ? status.report : null;
      const unattributed = status.unattributed && typeof status.unattributed === "object" ? status.unattributed : null;
      const incidents = Array.isArray(status.incidents) ? status.incidents.slice(-5).reverse() : [];
      const orphans = status.orphans && typeof status.orphans === "object" ? status.orphans : null;
      const orphanItems = orphans !== null && Array.isArray(orphans.items) ? orphans.items.slice(0, 10) : [];
      const orphanStale = orphans !== null && orphans.stale === true;
      const backoff = status.backoff && typeof status.backoff === "object" ? status.backoff : {};
      const heavyBlocked = backoff.active === true;
      const snapshotGuard = status.snapshotGuard && typeof status.snapshotGuard === "object" ? status.snapshotGuard : {};
      const snapshotGuardText =
        snapshotGuard.blocked === true
          ? snapshotGuard.reason === "heap-cap"
            ? safeT(t, "pluginSnapshotBlockedHeap", {
                heap: formatBytes(Number(snapshotGuard.heapUsed) || 0),
                cap: formatBytes(Number(snapshotGuard.heapCapBytes) || 0),
                factor: Number(snapshotGuard.factor) || 12,
              })
            : safeT(t, "pluginSnapshotBlockedHeadroom", {
                heap: formatBytes(Number(snapshotGuard.heapUsed) || 0),
                need: formatBytes(Number(snapshotGuard.needBytes) || 0),
                available:
                  snapshotGuard.availableCommit === null || snapshotGuard.availableCommit === undefined
                    ? "—"
                    : formatBytes(Number(snapshotGuard.availableCommit) || 0),
              })
          : null;
      const snapshotBlocked = heavyBlocked || snapshotGuard.blocked === true;
      const healthColor =
        health === null
          ? STATE_COLORS.unknown
          : health.grade === "good"
            ? STATE_COLORS.normal
            : health.grade === "fair"
              ? STATE_COLORS.warning
              : health.grade === "poor" || health.grade === "bad"
                ? STATE_COLORS.critical
                : STATE_COLORS.unknown;
      const capabilityInfo = capabilityLine(t, status);
      const capabilityHint = capabilityInfo.hint;
      const capabilityText = capabilityInfo.text;
      const activityText = activityLine(t, status);

      const actionDetail = action !== "observing" ? safeT(t, "actionDetail." + action) : null;

      let restartText = safeT(t, "restartNone");
      const lastRestart = status.lastRestart;
      if (lastRestart && typeof lastRestart === "object") {
        if (lastRestart.status === "succeeded") {
          restartText = safeT(t, "restartSucceeded", { pid: lastRestart.newPid ?? "—" });
        } else if (lastRestart.status === "failed") {
          restartText = safeT(t, "restartFailed", { reason: lastRestart.reason || "unknown" });
        } else {
          restartText = String(lastRestart.status || "unknown");
        }
        const before = lastRestart.memoryBefore && lastRestart.memoryBefore.pct;
        const after = lastRestart.memoryAfter && lastRestart.memoryAfter.pct;
        if (typeof before === "number" && typeof after === "number") {
          restartText += " · " + safeT(t, "restartMemory", { before: formatPct(before), after: formatPct(after) });
        }
        restartText += " · " + formatTime(lastRestart.finishedAt);
      }

      const onCancel = async () => {
        if (cancelState.busy) return;
        setCancelState({ busy: true, message: null });
        try {
          const response = await fetch(CANCEL_PATH, {
            method: "POST",
            headers: { "content-type": "application/json", Accept: "application/json" },
            body: "{}",
          });
          const data = await response.json().catch(() => null);
          if (response.ok && data && data.ok === true) {
            setCancelState({ busy: false, message: safeT(t, "cancelDone") });
            fetchStatus(true);
          } else {
            setCancelState({ busy: false, message: safeT(t, "cancelFailed", { message: (data && data.error) || "HTTP " + response.status }) });
          }
        } catch (error) {
          setCancelState({ busy: false, message: safeT(t, "cancelFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const cancelable = status.action && status.action.cancelable === true;
      const dot = h("span", {
        style: { width: 8, height: 8, borderRadius: "50%", background: STATE_COLORS[state], display: "inline-block", flex: "none" },
      });

      // P1: combined forecast from trend.json, with honest degradation.
      const forecastText = projection === null
        ? safeT(t, "forecastUnavailable")
        : projection.available === true && projection.minutesToCritical > 0
          ? safeT(t, "forecastEta", { minutes: Math.round(projection.minutesToCritical) })
          : safeT(t, projection.reason === "not-growing" ? "forecastFlat" : "forecastInsufficient", {
              message: projection.message || safeT(t, "forecastNoMessage"),
            });
      const forecastDetail = projection !== null && typeof projection.slopePctPerHour === "number"
        ? safeT(t, "forecastSlope", {
            slope: projection.slopePctPerHour,
            pct: typeof projection.latestPct === "number" ? formatPct(projection.latestPct) : "—",
          })
        : null;
      // P4 sparkline: hourly buckets of the last 1h / 24h / 7d, with threshold lines.
      const chartBuckets = Array.isArray(trend.buckets) ? trend.buckets : [];
      const chartCutoff = chartRange === "1h" ? 60 * 60 * 1000 : chartRange === "24h" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
      const chartNow = Date.now();
      const chartPoints = chartBuckets.filter((b) => b && typeof b.at === "number" && Number.isFinite(b.avg) && b.at >= chartNow - chartCutoff);
      const warnLine = typeof thresholds.warningPct === "number" ? thresholds.warningPct : 80;
      const critLine = typeof thresholds.criticalPct === "number" ? thresholds.criticalPct : 90;
      const chartLine = (color, y) => h("line", { x1: 0, x2: 100, y1: y, y2: y, stroke: color, strokeWidth: 0.5, strokeDasharray: "2 2", vectorEffect: "non-scaling-stroke" });
      const chartEvents = chartPoints.filter((b) => Number(b.actions) > 0);
      const chartPath = chartPoints.length > 1
        ? chartPoints.map((b, i) => (i === 0 ? "M" : "L") + ((i / (chartPoints.length - 1)) * 100).toFixed(1) + "," + Math.max(0, Math.min(100, 100 - b.avg)).toFixed(1)).join(" ")
        : null;

      const buttonStyle = (enabled) => ({
        font: "inherit",
        fontSize: 12,
        padding: "5px 12px",
        borderRadius: "var(--dsw-radius-md, 8px)",
        border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)",
        background: "transparent",
        color: enabled ? "var(--dsw-alias-label-primary, #1f2328)" : "var(--dsw-alias-label-dimmed, #b0b7c3)",
        cursor: enabled ? "pointer" : "default",
      });

      const onCopy = async () => {
        if (busy.kind !== null) return;
        setBusy({ kind: "copy", message: null });
        const copied = await copyToClipboard(buildDiagnostics(status));
        setBusy({ kind: null, message: copied ? safeT(t, "copyDone") : safeT(t, "copyFailed") });
      };

      const onExport = async () => {
        if (busy.kind !== null) return;
        setBusy({ kind: "export", message: null });
        try {
          await downloadEvents();
          setBusy({ kind: null, message: safeT(t, "exportDone") });
        } catch (error) {
          setBusy({ kind: null, message: safeT(t, "exportFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onPreRestartDownload = async (id, file) => {
        if (preRestartBusy !== null) return;
        setPreRestartBusy(file);
        setPreRestartMessage(null);
        try {
          await downloadPreRestartFile(id, file);
          setPreRestartBusy(null);
          setPreRestartMessage(safeT(t, "preRestartDownloadDone", { file }));
        } catch (error) {
          setPreRestartBusy(null);
          setPreRestartMessage(safeT(t, "preRestartDownloadFailed", { message: error && error.message ? error.message : String(error) }));
        }
      };

      const onResumeScan = async () => {
        if (busy.kind !== null) return;
        setBusy({ kind: "resume", message: null });
        try {
          const result = await postResumeScan();
          const data = result.data || {};
          let message;
          if (result.ok) {
            message =
              data.code === "resume.host-native"
                ? safeT(t, "resumeHostNativeScan")
                : Number(data.deferred) > 0
                  ? safeT(t, "resumeScanDeferred", { deferred: data.deferred })
                  : safeT(t, "resumeScanDone", { candidates: data.candidates ?? 0, resumed: data.resumed ?? 0 });
          } else if (data.code === "resume-disabled") {
            message = safeT(t, "resumeScanUnavailable", { code: data.code });
          } else {
            message = safeT(t, "resumeScanFailed", { message: data.error || data.code || "unknown" });
          }
          setBusy({ kind: null, message });
          fetchStatus(true);
        } catch (error) {
          setBusy({ kind: null, message: safeT(t, "resumeScanFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onPluginSample = async () => {
        if (pluginBusy.kind !== null) return;
        setPluginBusy({ kind: "sample", message: safeT(t, "pluginSampling", { seconds: pluginWindowSeconds }) });
        try {
          const result = await postPluginCommand(PLUGINS_SAMPLE_PATH);
          const data = result.data || {};
          let message;
          if (result.ok) {
            message = safeT(t, "pluginSampleDone", { bytes: formatBytes(data.totalBytes) });
          } else if (data.code === "plugins-disabled") {
            message = safeT(t, "pluginSampleUnavailable", { code: data.code });
          } else if (data.code === "pressure-critical") {
            message = safeT(t, "pluginPressureBlocked");
          } else {
            message = safeT(t, "pluginSampleFailed", { message: data.error || data.code || "unknown" });
          }
          setPluginBusy({ kind: null, message });
          fetchStatus(true);
        } catch (error) {
          setPluginBusy({ kind: null, message: safeT(t, "pluginSampleFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onPluginExport = async () => {
        if (pluginBusy.kind !== null) return;
        setPluginBusy({ kind: "export", message: null });
        try {
          const exported = await downloadHeapProfile();
          setPluginBusy({ kind: null, message: safeT(t, "pluginExportDone", { bytes: formatBytes(exported.bytes) }) });
          fetchStatus(true);
        } catch (error) {
          setPluginBusy({ kind: null, message: safeT(t, "pluginSampleFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onPluginSnapshot = async () => {
        if (pluginBusy.kind !== null) return;
        setPluginBusy({ kind: "snapshot", message: null });
        try {
          const result = await postPluginCommand(SNAPSHOT_PATH);
          const data = result.data || {};
          let message;
          if (result.ok) {
            message = safeT(t, "pluginSnapshotDone", { path: data.path || "heap snapshot", bytes: formatBytes(data.bytes) });
          } else if (data.code === "plugins-disabled") {
            message = safeT(t, "pluginSampleUnavailable", { code: data.code });
          } else if (data.code === "pressure-critical") {
            message = safeT(t, "pluginPressureBlocked");
          } else if (data.code === "snapshot-too-large") {
            message = safeT(t, "pluginSnapshotTooLarge", { reason: snapshotGuardText || data.error || data.code });
          } else {
            message = safeT(t, "pluginSnapshotFailed", { message: data.error || data.code || "unknown" });
          }
          setPluginBusy({ kind: null, message });
        } catch (error) {
          setPluginBusy({ kind: null, message: safeT(t, "pluginSnapshotFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onPluginSnapshotDiff = async () => {
        if (pluginBusy.kind !== null) return;
        setPluginBusy({ kind: "diff", message: null });
        setPluginDiff(null);
        try {
          const result = await postPluginCommand(SNAPSHOT_DIFF_PATH);
          const data = result.data || {};
          if (result.ok) {
            setPluginDiff(data);
            const delta = (Number(data.deltaBytes) >= 0 ? "+" : "") + formatBytes(Math.abs(Number(data.deltaBytes) || 0));
            setPluginBusy({
              kind: null,
              message: safeT(t, "pluginSnapshotDiffDone", {
                older: formatBytes(data.olderBytes),
                newer: formatBytes(data.newerBytes),
                delta,
                ms: data.elapsedMs ?? 0,
              }),
            });
          } else if (data.code === "need-two-snapshots") {
            setPluginBusy({ kind: null, message: safeT(t, "pluginSnapshotDiffNeedTwo") });
          } else if (data.code === "plugins-disabled") {
            setPluginBusy({ kind: null, message: safeT(t, "pluginSampleUnavailable", { code: data.code }) });
          } else if (data.code === "pressure-critical") {
            setPluginBusy({ kind: null, message: safeT(t, "pluginPressureBlocked") });
          } else {
            setPluginBusy({ kind: null, message: safeT(t, "pluginSnapshotDiffFailed", { message: data.error || data.code || "unknown" }) });
          }
        } catch (error) {
          setPluginBusy({ kind: null, message: safeT(t, "pluginSnapshotDiffFailed", { message: error && error.message ? error.message : String(error) }) });
        }
      };

      const onBundle = async () => {
        if (bundleBusy) return;
        setBundleBusy(true);
        try {
          const result = await downloadBundle();
          setBundleMessage(safeT(t, "bundleDone", { bytes: formatBytes(result.bytes), events: result.events }));
        } catch (error) {
          setBundleMessage(safeT(t, "bundleFailed", { message: error && error.message ? error.message : String(error) }));
        } finally {
          setBundleBusy(false);
        }
      };

      const onOrphanScan = async () => {
        if (orphanBusy) return;
        setOrphanBusy(true);
        setOrphanMessage(null);
        try {
          const result = await postOrphanScan();
          if (result.ok !== true) {
            const data = result.data || {};
            setOrphanMessage(safeT(t, "orphanFailed", { message: data.error || data.code || "unknown" }));
          }
          await fetchStatus(true).catch(() => null);
        } catch (error) {
          setOrphanMessage(safeT(t, "orphanFailed", { message: String((error && error.message) || error) }));
        } finally {
          setOrphanBusy(false);
        }
      };

      const runOrphanKill = async (pid) => {
        setOrphanKill({ pid, phase: "busy" });
        try {
          const result = await postOrphanKill(pid);
          if (result.ok === true) {
            setOrphanKill({ pid, phase: "done" });
            await fetchStatus(true).catch(() => null);
          } else {
            const data = result.data || {};
            const message =
              data.code === "stale-orphans"
                ? safeT(t, "orphanStale")
                : safeT(t, "orphanKillFailed", { message: data.error || data.code || "unknown" });
            setOrphanKill({ pid, phase: "error", message });
          }
        } catch (error) {
          setOrphanKill({ pid, phase: "error", message: safeT(t, "orphanKillFailed", { message: String((error && error.message) || error) }) });
        }
      };

      const resumeScanMessage =
        resume.lastScan && resume.lastScan.ok === true
          ? resume.lastScan.code === "resume.host-native"
            ? safeT(t, "resumeHostNativeScan")
            : Number(resume.lastScan.deferred ? resume.lastScan.deferred.length : 0) > 0
              ? safeT(t, "resumeScanDeferred", { deferred: resume.lastScan.deferred.length })
              : safeT(t, "resumeScanDone", { candidates: resume.lastScan.candidates ?? 0, resumed: resume.lastScan.resumed ?? 0 })
          : resume.lastScan && resume.lastScan.ok === false
            ? safeT(t, "resumeScanFailed", { message: resume.lastScan.error || resume.lastScan.code || "unknown" })
            : null;

      return h(
        "div",
        { style: { border: "0.5px solid var(--dsw-alias-settings-card-stroke, #e5e7eb)", borderRadius: "var(--dsw-radius-lg, 12px)", background: "var(--dsw-alias-settings-card-fill, transparent)", maxWidth: 720 } },
        props.hideTitle
          ? null
          : h(
          "div",
          { style: { padding: "14px 16px 10px", display: "flex", flexDirection: "column", gap: 4 } },
          h(
            "div",
            { style: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" } },
            h("span", { style: { fontSize: 15, fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, safeT(t, "title")),
            h("span", { style: { fontSize: 11, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "version", { version: plugin.version || "?" })),
            h(
              "a",
              {
                href: GITHUB_URL,
                target: "_blank",
                rel: "noreferrer noopener",
                title: safeT(t, "githubHint"),
                style: {
                  marginLeft: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  color: "var(--dsw-alias-label-secondary, #5c6570)",
                  textDecoration: "none",
                },
              },
              h(
                "svg",
                { viewBox: "0 0 16 16", width: 14, height: 14, "aria-hidden": "true", focusable: "false", style: { fill: "currentColor" } },
                h("path", {
                  d: "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z",
                })
              ),
              safeT(t, "githubLabel")
            )
          ),
          h("div", { style: { fontSize: 13, color: "var(--dsw-alias-label-tertiary, #8b93a1)", lineHeight: "20px" } }, safeT(t, "subtitle")),
          guard.error !== null
            ? h("div", { style: { fontSize: 12, color: STATE_COLORS.critical, lineHeight: "18px" } }, safeT(t, "offline", { message: guard.error }))
            : null,
          platform.supported === false
            ? h("div", { style: { fontSize: 12, color: STATE_COLORS.warning, lineHeight: "18px" } }, safeT(t, "unsupported", { reason: platform.reason || "unsupported" }))
            : null
        ),
        h(
          "div",
          { style: { margin: "0 16px", borderTop: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)", padding: "12px 0", display: "flex", flexDirection: "column", gap: 12 } },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
            dot,
            h("span", { style: { fontSize: 14, fontWeight: 600, color: "var(--dsw-alias-label-primary, #1f2328)" } }, safeT(t, "state." + state)),
            h("span", { style: { fontSize: 13, color: "var(--dsw-alias-label-secondary, #5c6570)" } }, safeT(t, "action." + action)),
            pressure.stale === true
              ? h("span", { style: { fontSize: 12, color: STATE_COLORS.warning } }, safeT(t, "stale"))
              : null
          ),
          actionDetail
            ? h("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)", lineHeight: "18px" } }, actionDetail)
            : null,
          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px 16px" } },
            h(Metric, { label: safeT(t, "used"), value: formatBytes(pressure.commitUsed) }),
            h(Metric, { label: safeT(t, "limit"), value: formatBytes(pressure.commitLimit) }),
            h(Metric, { label: safeT(t, "pct"), value: formatPct(pressure.pct) }),
            eta !== null && eta.available === true
              ? h(Metric, {
                  label: safeT(t, "etaLabel"),
                  value:
                    eta.etaMs !== null && eta.etaMs < 60000
                      ? safeT(t, "etaSoon")
                      : formatDuration(eta.etaMs),
                })
              : null,
            h(Metric, { label: safeT(t, "available"), value: formatBytes(pressure.availableCommit) }),
            h(Metric, { label: safeT(t, "physical"), value: formatBytes(pressure.physicalTotal) + " / " + formatBytes(pressure.physicalAvailable) }),
            h(Metric, { label: safeT(t, "hostRss"), value: formatBytes(plugin.hostRss) }),
            h(Metric, { label: safeT(t, "sampleAge"), value: formatAge(collector.sampleAgeMs) }),
            h(Metric, { label: safeT(t, "cooldownLabel"), value: cooldown.active === true ? formatDuration(cooldown.remainingMs) : safeT(t, "cooldownNone") })
          ),
          h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-secondary, #5c6570)" } },
            h("div", null, h("strong", { style: { fontWeight: 600 } }, safeT(t, "capabilityLabel") + ": "), capabilityText),
            capabilityHint ? h("div", { style: { color: STATE_COLORS.warning } }, capabilityHint) : null,
            h("div", null, h("strong", { style: { fontWeight: 600 } }, safeT(t, "activityLabel") + ": "), activityText),
            h("div", null, safeT(t, autoRestart.enabled === true ? "enabledOn" : "enabledOff")),
            h("div", null, safeT(t, "lastRestart", { text: restartText })),
            status.lastEvent && typeof status.lastEvent === "object"
              ? h("div", null, safeT(t, "lastEvent", { kind: status.lastEvent.kind || "unknown", time: formatTime(status.lastEvent.at) }))
              : null,
            status.lastError && typeof status.lastError === "object"
              ? h("div", { style: { color: STATE_COLORS.critical } }, safeT(t, "lastError", { source: status.lastError.source || "unknown", message: status.lastError.message || "" }))
              : null
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
            h(
              "button",
              {
                type: "button",
                disabled: !cancelable || cancelState.busy,
                onClick: onCancel,
                style: {
                  font: "inherit",
                  fontSize: 12,
                  padding: "5px 12px",
                  borderRadius: "var(--dsw-radius-md, 8px)",
                  border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)",
                  background: "var(--dsw-alias-bg-layer-2, transparent)",
                  color: cancelable ? "var(--dsw-alias-label-primary, #1f2328)" : "var(--dsw-alias-label-dimmed, #b0b7c3)",
                  cursor: cancelable && !cancelState.busy ? "pointer" : "default",
                },
              },
              cancelState.busy ? safeT(t, "cancelInProgress") : safeT(t, "cancel")
            ),
            h(
              "button",
              {
                type: "button",
                disabled: busy.kind !== null,
                onClick: async () => {
                  if (busy.kind !== null) return;
                  setBusy({ kind: "refresh", message: null });
                  try {
                    await Promise.all([
                      Promise.race([fetchStatus(true), sleepMs(REFRESH_TIMEOUT_MS)]),
                      sleepMs(MIN_REFRESH_FEEDBACK_MS),
                    ]);
                  } finally {
                    setBusy({ kind: null, message: null });
                  }
                },
                style: {
                  font: "inherit",
                  fontSize: 12,
                  padding: "5px 12px",
                  borderRadius: "var(--dsw-radius-md, 8px)",
                  border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)",
                  background: "transparent",
                  color: busy.kind === null ? "var(--dsw-alias-label-secondary, #5c6570)" : "var(--dsw-alias-label-dimmed, #b0b7c3)",
                  cursor: busy.kind === null ? "pointer" : "default",
                  minWidth: 78,
                },
              },
              busy.kind === "refresh" ? safeT(t, "refreshing") : safeT(t, "refresh")
            ),
            h(
              "button",
              {
                type: "button",
                disabled: busy.kind !== null,
                onClick: onCopy,
                style: buttonStyle(busy.kind === null),
              },
              safeT(t, "copyDiagnostics")
            ),
            h(
              "button",
              {
                type: "button",
                disabled: busy.kind !== null,
                onClick: onExport,
                style: buttonStyle(busy.kind === null),
              },
              safeT(t, "exportEvents")
            ),
            h(
              "button",
              {
                type: "button",
                disabled: !resumeEnabled || busy.kind !== null,
                onClick: onResumeScan,
                title: resumeEnabled ? "" : safeT(t, "resumeOff"),
                style: buttonStyle(resumeEnabled && busy.kind === null),
              },
              busy.kind === "resume" ? safeT(t, "resumeScanning") : safeT(t, "resumeScan")
            ),
            !cancelable ? h("span", { style: { fontSize: 11, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "cancelIdle")) : null
          ),
          cancelState.message
            ? h("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #5c6570)" } }, cancelState.message)
            : null,
          busy.message ? h(TextRow, null, busy.message) : null,
          h(
            "div",
            { role: "tablist", style: { display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "0.5px solid var(--dsw-alias-border-l2, #e5e7eb)", paddingBottom: 8 } },
            ...[
              ["overview", "tabOverview"],
              ["memory", "tabMemory"],
              ["diagnostics", "tabDiagnostics"],
              ["insights", "tabInsights"],
            ].map(([value, key]) =>
              h(
                "button",
                {
                  key: value,
                  type: "button",
                  role: "tab",
                  "aria-selected": tab === value,
                  onClick: () => setTab(value),
                  style: {
                    font: "inherit",
                    fontSize: 12,
                    padding: "5px 12px",
                    borderRadius: "var(--dsw-radius-md, 8px)",
                    border: "1px solid " + (tab === value ? "var(--dsw-alias-border-accent, #6b8cff)" : "var(--dsw-alias-border-l2, #e5e7eb)"),
                    background: tab === value ? "var(--dsw-alias-bg-accent-weak, rgba(107,140,255,0.12))" : "transparent",
                    color: tab === value ? "var(--dsw-alias-label-primary, #1f2328)" : "var(--dsw-alias-label-secondary, #5c6570)",
                    fontWeight: tab === value ? 600 : 400,
                    cursor: "pointer",
                  },
                },
                safeT(t, key)
              )
            )
          ),
          h(
            Section,
            { title: safeT(t, "healthTitle"), hidden: tab !== "overview" },
            health === null
              ? h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "loading"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  h(
                    TextRow,
                    { color: healthColor },
                    h("strong", { style: { fontWeight: 600 } }, String(health.score)),
                    " · ",
                    safeT(t, "healthGrade." + (health.grade || "unknown")),
                    healthPenalties.length === 0 ? "" : " · " + safeT(t, "healthPenaltyLabel") + ": " +
                      healthPenalties
                        .slice(0, 3)
                        .map((entry) => safeT(t, "healthComponentLabels." + entry.key))
                        .join(" · ")
                  ),
                  healthPenalties.length === 0
                    ? h(TextRow, { color: STATE_COLORS.normal }, safeT(t, "healthPenaltyNone"))
                    : healthPenalties.slice(0, 4).map((entry, index) =>
                        h(
                          TextRow,
                          { key: "hp-" + String(entry.key) + "-" + String(index), color: STATE_COLORS.warning },
                          safeT(t, "healthPenalty", {
                            label: safeT(t, "healthComponentLabels." + entry.key),
                            penalty: entry.penalty,
                            value: entry.value === null || entry.value === undefined ? safeT(t, "healthNoData") : formatPct(entry.value),
                          })
                        )
                      ),
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "healthComponentsLabel")),
                  healthComponents.map((entry, index) =>
                    h(
                      TextRow,
                      {
                        key: "hc-" + String(entry.key) + "-" + String(index),
                        color: entry.penalty >= 0.5 ? STATE_COLORS.warning : "var(--dsw-alias-label-secondary, #5c6570)",
                      },
                      safeT(t, "healthComponent", {
                        label: safeT(t, "healthComponentLabels." + entry.key),
                        weight: entry.weight,
                        penalty: entry.penalty,
                        value:
                          entry.available === false
                            ? safeT(t, "healthNoData")
                            : entry.key === "renderer"
                              ? formatBytes(entry.value)
                              : entry.key === "crashes" || entry.key === "plugins"
                                ? String(entry.value ?? "—")
                                : formatPct(entry.value),
                      })
                    )
                  ),
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "healthFoot"))
                )
          ),
          h(
            Section,
            { title: safeT(t, "adviceTitle"), hidden: tab !== "overview" },
            adviceData === null
              ? h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "loading"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 5 } },
                  h(
                    TextRow,
                    null,
                    safeT(t, "adviceSummary", { total: adviceData.total ?? adviceItems.length, actions: adviceData.actionCount ?? 0 })
                  ),
                  adviceItems.length === 0
                    ? h(TextRow, { color: STATE_COLORS.normal }, safeT(t, "adviceNone"))
                    : adviceItems.map((entry, index) =>
                        h(
                          "div",
                          {
                            key: "adv-" + String(entry.key) + "-" + String(index),
                            style: { display: "flex", flexDirection: "column", gap: 1, paddingLeft: 0 },
                          },
                          h(
                            TextRow,
                            {
                              color:
                                entry.severity === "critical"
                                  ? STATE_COLORS.critical
                                  : entry.severity === "warn"
                                    ? STATE_COLORS.warning
                                    : "var(--dsw-alias-label-secondary, #5c6570)",
                            },
                            "• " + adviceText(t, entry) + " [" + safeT(t, "adviceKinds." + entry.kind) + "]"
                          ),
                          h(
                            TextRow,
                            { key: "why", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                            safeT(t, "adviceHowLabel") + ": " + safeT(t, "adviceHows." + entry.how)
                          )
                        )
                      ),
                  adviceData.truncated === true
                    ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "adviceTruncated", { shown: adviceItems.length, total: adviceData.total }))
                    : null,
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "adviceFoot"))
                )
          ),
          h(
            Section,
            { title: safeT(t, "rendererTitle"), hidden: tab !== "memory" },
            renderer === null || renderer.available !== true
              ? h(
                  TextRow,
                  { color: STATE_COLORS.unknown },
                  renderer !== null && renderer.stale === true
                    ? safeT(t, "rendererStale", { age: formatAge(renderer.ageMs) })
                    : safeT(t, "rendererNoData")
                )
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 2 } },
                  h(
                    TextRow,
                    null,
                    safeT(t, "rendererValue", { used: formatBytes(renderer.usedBytes), limit: formatBytes(renderer.limitBytes) })
                  ),
                  typeof renderer.ageMs === "number"
                    ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "sampleAge") + ": " + formatAge(renderer.ageMs))
                    : null
                ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "rendererFoot"))
          ),
          h(
            Section,
            { title: safeT(t, "minidumpTitle"), hidden: tab !== "diagnostics" },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
              h(
                "button",
                {
                  type: "button",
                  disabled: minidumpBusy,
                  onClick: async () => {
                    if (minidumpBusy) return;
                    setMinidumpBusy(true);
                    setMinidumpMessage(null);
                    try {
                      const result = await postMinidumpScan();
                      if (result.ok !== true) {
                        setMinidumpMessage(safeT(t, "minidumpFailed", { message: (result.data && (result.data.error || result.data.code)) || "unknown" }));
                      } else {
                        await fetchStatus(true).catch(() => null);
                      }
                    } catch (error) {
                      setMinidumpMessage(safeT(t, "minidumpFailed", { message: String((error && error.message) || error) }));
                    } finally {
                      setMinidumpBusy(false);
                    }
                  },
                  style: buttonStyle(!minidumpBusy),
                },
                minidumpBusy ? safeT(t, "minidumpScanning") : safeT(t, "minidumpScan")
              )
            ),
            minidumpMessage !== null ? h(TextRow, { color: STATE_COLORS.critical }, minidumpMessage) : null,
            minidumps === null
              ? h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "minidumpNone"))
              : minidumps.available !== true
                ? h(
                    TextRow,
                    { color: STATE_COLORS.unknown },
                    safeT(t, "minidumpUnavailable." + String(minidumps.reason || "not-scanned"))
                  )
                : h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: 3 } },
                    minidumps.dir ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "minidumpDir", { dir: minidumps.dir })) : null,
                    minidumpDumps.length === 0
                      ? h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "minidumpUnavailable.no-dumps"))
                      : minidumpDumps.map((dump, index) =>
                          h(
                            "div",
                            { key: "md-" + String(index), style: { display: "flex", flexDirection: "column", gap: 1 } },
                            h(
                              TextRow,
                              { color: dump.exception && dump.exception.label ? STATE_COLORS.warning : "var(--dsw-alias-label-secondary, #5c6570)" },
                              safeT(t, "minidumpDump", {
                                time: formatTime(dump.modifiedAt),
                                bytes: formatBytes(dump.bytes),
                                label: (dump.exception && dump.exception.label) || "MDMP",
                              })
                            ),
                            dump.modules && Number(dump.modules.total) > 0
                              ? h(
                                  TextRow,
                                  { key: "modules", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                                  safeT(t, "minidumpModules", {
                                    total: dump.modules.total,
                                    top: (Array.isArray(dump.modules.top) ? dump.modules.top : []).slice(0, 3).map((entry) => entry.name + " " + formatBytes(entry.size)).join(" · ") || "—",
                                  })
                                )
                              : null,
                            dump.memory && Number(dump.memory.entries) > 0
                              ? h(
                                  TextRow,
                                  { key: "memory", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                                  safeT(t, "minidumpMemory", {
                                    entries: dump.memory.entries,
                                    committed: formatBytes(dump.memory.committedBytes),
                                    reserved: formatBytes(dump.memory.reservedBytes),
                                  })
                                )
                              : null
                          )
                        )
                  ),
            report !== null
              ? report.available === true
                ? h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: 4 } },
                    h(
                      "button",
                      {
                        type: "button",
                        disabled: reportBusy,
                        onClick: async () => {
                          if (reportBusy) return;
                          setReportBusy(true);
                          setReportMessage(null);
                          try {
                            const result = await downloadReport();
                            setReportMessage({
                              text: safeT(t, "reportDone", { filename: result.filename, bytes: formatBytes(result.bytes) }),
                              error: false,
                            });
                          } catch (error) {
                            setReportMessage({
                              text: safeT(t, "reportFailed", { message: String((error && error.message) || error) }),
                              error: true,
                            });
                          } finally {
                            setReportBusy(false);
                          }
                        },
                        style: buttonStyle(!reportBusy),
                      },
                      reportBusy ? safeT(t, "reportBusy") : safeT(t, "reportDownload")
                    ),
                    reportMessage !== null
                      ? h(
                          TextRow,
                          { color: reportMessage.error === true ? STATE_COLORS.critical : "var(--dsw-alias-label-secondary, #5c6570)" },
                          reportMessage.text
                        )
                      : null,
                    h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "reportFoot"))
                  )
                : h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: 2 } },
                    h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "reportNone")),
                    h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "reportFoot"))
                  )
              : null,
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "minidumpFoot"))
          ),
          h(
            Section,
            { title: safeT(t, "attributionTitle"), hidden: tab !== "memory" },
            attribution.ok === true
              ? h(
                  TextRow,
                  null,
                  safeT(t, "attributionSummary", {
                    count: attribution.dshCount ?? "—",
                    bytes: formatBytes(attribution.dshBytes),
                    share: formatPct(attribution.sharePct),
                  }) + safeT(t, "attributionAge", { age: formatAge(attribution.ageMs) })
                )
              : h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "attributionNone", { error: attribution.error || "unknown" })),
            h(
              TextRow,
              null,
              h("strong", { style: { fontWeight: 600 } }, safeT(t, "gateLabel") + ": "),
              safeT(t, "gate." + gateKey(gate.code), { share: formatPct(gate.sharePct), gate: formatPct(gate.gatePct) })
            ),
            h(AttributionGroups, { t, attribution, limit: 5, expandable: true }),
            h(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: 4 } },
              h(
                TextRow,
                { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                safeT(t, "groupGrowLabel") + ": " +
                  (groupAlerts.length === 0
                    ? safeT(t, "groupNone", { grow: formatMb(Number(thresholds.residentGrowMb) || 0) })
                    : "")
              ),
              groupAlerts.map((alert, index) =>
                h(
                  TextRow,
                  {
                    key: "group-" + String(alert.name || index) + "-" + String(alert.at ?? index),
                    color: alert.dsh === true ? STATE_COLORS.warning : STATE_COLORS.critical,
                  },
                  safeT(t, alert.dsh === true ? "groupDsh" : "groupOther", {
                    name: alert.name || "unknown",
                    count: alert.count ?? "?",
                    span: formatDuration(Math.max(60000, Number(alert.spanMs) || 0)),
                    delta: formatMb(Math.round((Number(alert.growthBytes) || 0) / (1024 * 1024))),
                    mb: formatMb(Math.round((Number(alert.bytes) || 0) / (1024 * 1024))),
                  })
                )
              )
            ),
            h(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: 4 } },
              h(
                TextRow,
                { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                safeT(t, "residentGrowLabel") + ": " +
                  (residentAlerts.length === 0
                    ? safeT(t, "residentNone", { grow: formatMb(Number(thresholds.residentGrowMb) || 0) })
                    : "")
              ),
              residentAlerts.map((alert, index) =>
                h(
                  TextRow,
                  { key: String(alert.pid) + "-" + String(alert.at ?? index), color: alert.dsh === true ? STATE_COLORS.warning : STATE_COLORS.critical },
                  safeT(t, alert.dsh === true ? "residentDsh" : "residentOther", {
                    name: alert.name || "unknown",
                    pid: alert.pid ?? "?",
                    span: formatDuration(Math.max(60000, Number(alert.spanMs) || 0)),
                    delta: formatMb(Math.round((Number(alert.growthBytes) || 0) / (1024 * 1024))),
                    mb: formatMb(Math.round((Number(alert.bytes) || 0) / (1024 * 1024))),
                    age: typeof alert.ageMin === "number" ? formatDuration(alert.ageMin * 60000) : "—",
                  })
                )
              ),
              residentAlerts.map((alert, index) =>
                alert.exePath
                  ? h(TextRow, { key: "exe-" + String(alert.pid) + "-" + String(index), color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "residentExe", { path: alert.exePath }))
                  : null
              )
            )
          ),
          h(
            Section,
            { title: safeT(t, "orphanTitle"), hidden: tab !== "diagnostics" },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
              h(
                "button",
                {
                  type: "button",
                  disabled: orphanBusy || platform.supported === false,
                  onClick: onOrphanScan,
                  style: buttonStyle(!orphanBusy && platform.supported !== false),
                },
                orphanBusy ? safeT(t, "orphanScanning") : safeT(t, "orphanScan")
              )
            ),
            orphanMessage !== null ? h(TextRow, { color: STATE_COLORS.critical }, orphanMessage) : null,
            platform.supported === false
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "orphanUnsupported"))
              : orphans === null || orphans.ok !== true
                ? h(
                    TextRow,
                    { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                    orphans !== null && orphans.error && orphans.error !== "not-scanned"
                      ? safeT(t, "orphanFailed", { message: orphans.error })
                      : safeT(t, "orphanNever")
                  )
                : h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: 5 } },
                    h(
                      TextRow,
                      { color: orphanItems.length > 0 ? STATE_COLORS.warning : "var(--dsw-alias-label-tertiary, #8b93a1)" },
                      orphanItems.length > 0
                        ? safeT(t, "orphanFound", {
                            count: orphanItems.length,
                            mb: formatBytes(orphanItems.reduce((sum, item) => sum + (Number(item.bytes) || 0), 0)),
                          })
                        : safeT(t, "orphanNone")
                    ),
                    orphanStale ? h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "orphanStale")) : null,
                    orphanItems.map((item, index) => {
                      const pid = item.pid;
                      const phase = orphanKill !== null && orphanKill.pid === pid ? orphanKill.phase : null;
                      const controls =
                        phase === "confirm"
                          ? h(
                              "span",
                              { style: { display: "flex", gap: 4, alignItems: "center", flex: "0 0 auto", flexWrap: "wrap" } },
                              h("span", { style: { fontSize: 10, color: STATE_COLORS.warning, whiteSpace: "nowrap" } }, safeT(t, "orphanKillConfirm")),
                              h("button", { type: "button", onClick: () => runOrphanKill(pid), style: buttonStyle(true) }, safeT(t, "orphanKillYes")),
                              h("button", { type: "button", onClick: () => setOrphanKill(null), style: buttonStyle(false) }, safeT(t, "killConfirmNo"))
                            )
                          : phase === "busy"
                            ? h("span", { style: { fontSize: 10, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "killBusy"))
                            : phase === "done"
                              ? h("span", { style: { fontSize: 10, color: STATE_COLORS.normal } }, safeT(t, "orphanKillDone", { name: item.name || "unknown", pid }))
                              : phase === "error"
                                ? h("span", { style: { fontSize: 10, color: STATE_COLORS.critical } }, orphanKill.message)
                                : h(
                                    "button",
                                    { type: "button", onClick: () => setOrphanKill({ pid, phase: "confirm" }), style: buttonStyle(false) },
                                    safeT(t, "orphanKill")
                                  );
                      return h(
                        "div",
                        { key: String(pid ?? index), style: { display: "flex", flexDirection: "column", gap: 1 } },
                        h(
                          "div",
                          { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 11, lineHeight: "17px" } },
                          h(
                            "span",
                            { style: { flex: "1 1 auto", minWidth: 0, color: "var(--dsw-alias-label-secondary, #5c6570)", wordBreak: "break-word" } },
                            safeT(t, "orphanItem", {
                              pid: pid ?? "?",
                              name: item.name || "unknown",
                              mb: formatBytes(item.bytes),
                              age: typeof item.ageMin === "number" ? formatDuration(item.ageMin * 60000) : "—",
                            })
                          ),
                          controls
                        ),
                        item.exePath
                          ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "orphanExe", { path: item.exePath }))
                          : null
                      );
                    })
                  ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "orphanNote")),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "orphanFoot"))
          ),
          h(
            Section,
            { title: safeT(t, "systemTitle"), hidden: tab !== "memory" },
            system.ok === true
              ? h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  h(TextRow, null, safeT(t, "commitUsed") + ": " + formatBytes(system.commitUsed) + " / " + formatBytes(system.commitLimit)),
                  h(
                    TextRow,
                    null,
                    safeT(t, "commitHeadroom") + ": " + formatBytes((Number(system.commitLimit) || 0) - (Number(system.physicalTotal) || 0)) +
                      " · " + safeT(t, "physical") + ": " + formatBytes(system.physicalTotal) + " / " + formatBytes(system.physicalAvailable)
                  ),
                  pagefiles.length > 0
                    ? h(
                        TextRow,
                        null,
                        safeT(t, "pagefileLabel") + ": " +
                          pagefiles.map((file) => safeT(t, "pagefileItem", { path: file.path, size: formatMb(file.currentMb) })).join(" · ")
                      )
                    : h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "pagefileNone")),
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pagefileAction"))
                )
              : h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "systemNone", { error: system.error || "unknown" }))
          ),
          unattributed !== null && unattributed.available === true
            ? h(
                Section,
                { title: safeT(t, "unattributedTitle"), hidden: tab !== "memory" },
                h(
                  TextRow,
                  null,
                  safeT(t, "unattributedLine", {
                    process: formatBytes(unattributed.processBytes),
                    processPct: formatPct(unattributed.processPct),
                    remainder: formatBytes(unattributed.remainderBytes),
                    remainderPct: formatPct(unattributed.remainderPct),
                  })
                ),
                h(
                  TextRow,
                  null,
                  safeT(t, "unattributedPools", {
                    paged: formatBytes(unattributed.kernelPagedBytes),
                    nonpaged: formatBytes(unattributed.kernelNonpagedBytes),
                    cache: formatBytes(unattributed.systemCacheBytes),
                  })
                ),
                h(
                  TextRow,
                  { color: unattributed.verdict === "processes" ? STATE_COLORS.normal : STATE_COLORS.warning },
                  safeT(t, "unattributedVerdict." + String(unattributed.verdict || "other"))
                ),
                h(
                  TextRow,
                  { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                  safeT(t, "unattributedFoot", {
                    accessible: unattributed.accessible ?? "—",
                    total: unattributed.processCount ?? "—",
                  })
                )
              )
            : null,
          h(
            Section,
            { title: safeT(t, "crashTitle", { days: crashes.days ?? 7 }), hidden: tab !== "diagnostics" },
            crashes.ok === true
              ? h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  h(TextRow, null, safeT(t, "crashCounts", { crash: crashes.crashCount ?? 0, event: crashes.eventCount ?? 0 })),
                  Number(crashes.faultCount) > 0
                    ? h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "crashFaults", { fault: crashes.faultCount }))
                    : null,
                  crashItems.length === 0
                    ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "crashNone"))
                    : crashItems.map((item, index) => {
                        const trail =
                          item.trail && Array.isArray(item.trail.samples) && item.trail.samples.length > 0
                            ? item.trail
                            : null;
                        const oom = item.oom && typeof item.oom === "object" ? item.oom : null;
                        const rowColor =
                          item.severity === "critical"
                            ? STATE_COLORS.critical
                            : item.severity === "warn"
                              ? STATE_COLORS.warning
                              : "var(--dsw-alias-label-secondary, #5c6570)";
                        return h(
                          "div",
                          {
                            key: String(item.at) + "-" + String(index),
                            style: { display: "flex", flexDirection: "column", gap: 2 },
                          },
                          h(
                            TextRow,
                            { color: rowColor },
                            formatTime(item.at) + " · " + labeled(t, "crashCodes", item.code) +
                              (item.module ? " · [" + item.module + "]" : "") +
                              (item.detail ? " · " + item.detail : "") +
                              (Array.isArray(item.sources) && item.sources.length > 1 ? " · " + item.sources.join("+") : "")
                          ),
                          trail === null
                            ? null
                            : h(
                                "div",
                                {
                                  style: { display: "flex", flexDirection: "column", gap: 1, paddingLeft: 10 },
                                },
                                h(
                                  TextRow,
                                  { key: "trail-title", color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                                  safeT(t, "crashTrailTitle", {
                                    count: trail.samples.length,
                                    time: formatTime(trail.endAt),
                                  })
                                ),
                                oom !== null && oom.oomClass
                                  ? h(
                                      TextRow,
                                      { key: "trail-oom", color: STATE_COLORS.warning },
                                      safeT(t, "crashOom", {
                                        kind: labeled(t, "crashOomClasses", oom.oomClass),
                                      })
                                    )
                                  : null,
                                trail.samples.map((sample, sampleIndex) =>
                                  h(
                                    TextRow,
                                    {
                                      key: "trail-" + String(sampleIndex),
                                      color: "var(--dsw-alias-label-tertiary, #8b93a1)",
                                    },
                                    safeT(t, "crashTrailLine", {
                                      time: formatTime(sample.at),
                                      pct: formatPct(sample.pct),
                                      heap: formatBytes(sample.heapUsed),
                                      total: formatBytes(sample.heapTotal),
                                      external: formatBytes(sample.external),
                                    })
                                  )
                                )
                              )
                        );
                      }),
                  blackboxPrevious === null
                    ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "blackboxNone"))
                    : h(
                        "div",
                        { style: { display: "flex", flexDirection: "column", gap: 2, paddingTop: 4 } },
                        h(
                          TextRow,
                          { key: "blackbox-title", color: "var(--dsw-alias-label-secondary, #5c6570)" },
                          safeT(t, "blackboxTitle")
                        ),
                        blackboxSamples.map((sample, index) =>
                          h(
                            "div",
                            { key: "blackbox-" + String(index) },
                            h(
                              TextRow,
                              {
                                color:
                                  typeof sample.pct === "number" && sample.pct >= 90
                                    ? STATE_COLORS.critical
                                    : typeof sample.pct === "number" && sample.pct >= 80
                                      ? STATE_COLORS.warning
                                      : "var(--dsw-alias-label-tertiary, #8b93a1)",
                              },
                              safeT(t, "blackboxLine", {
                                time: formatTime(sample.at),
                                pct: typeof sample.pct === "number" ? formatPct(sample.pct) : "—",
                                rss: typeof sample.rss === "number" ? formatBytes(sample.rss) : "—",
                                heap: typeof sample.heapUsed === "number" ? formatBytes(sample.heapUsed) : "—",
                                state: sample.state || "unknown",
                              })
                            ),
                            typeof sample.rendererUsedBytes === "number" || typeof sample.rendererHeapTotal === "number"
                              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "blackboxRenderer", {
                                  renderer: typeof sample.rendererUsedBytes === "number" ? formatBytes(sample.rendererUsedBytes) : "—",
                                  total: typeof sample.rendererHeapTotal === "number" ? formatBytes(sample.rendererHeapTotal) : "—",
                                }))
                              : null
                          )
                        )
                      )
                )
              : h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "crashUnavailable", { error: crashes.error || "unknown" }))
          ),
          h(
            Section,
            { title: safeT(t, "historyTitle"), hidden: tab !== "diagnostics" },
            historyItems.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "historyNone"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 3 } },
                  historyItems.map((entry, index) =>
                    h(
                      TextRow,
                      { key: String(entry.at) + "-" + String(index) },
                      safeT(t, "historyItem", {
                        kind: labeled(t, "historyKinds", entry.kind || "unknown"),
                        pct: entry.pressure && typeof entry.pressure.pct === "number" ? formatPct(entry.pressure.pct) : "—",
                        time: formatTime(entry.at),
                      })
                    )
                  )
                ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "historyFoot"))
          ),
          h(
            Section,
            { title: safeT(t, "incidentTitle"), hidden: tab !== "diagnostics" },
            incidents.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "incidentNone"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 5 } },
                  incidents.map((entry, index) => {
                    const attribution = entry.attribution && typeof entry.attribution === "object" ? entry.attribution : null;
                    const groups = attribution !== null && Array.isArray(attribution.groups) ? attribution.groups.slice(0, 3) : [];
                    const top = groups.map((group) => (group.name || "unknown") + " " + formatBytes(group.bytes)).join(" · ");
                    return h(
                      "div",
                      { key: String(entry.id || index), style: { display: "flex", flexDirection: "column", gap: 2 } },
                      h(
                        TextRow,
                        { color: entry.to === "critical" ? STATE_COLORS.critical : STATE_COLORS.warning },
                        safeT(t, "incidentRow", {
                          time: formatTime(entry.at),
                          state: safeT(t, "state." + String(entry.to || "unknown")),
                          pct: formatPct(entry.pct),
                        })
                      ),
                      attribution !== null && groups.length > 0
                        ? h(
                            TextRow,
                            { color: "var(--dsw-alias-label-secondary, #5c6570)" },
                            safeT(t, "incidentAttribution", { share: formatPct(attribution.sharePct), top })
                          )
                        : h(TextRow, { color: STATE_COLORS.unknown }, safeT(t, "incidentAttributionNone")),
                      typeof entry.attributionFilledAt === "number"
                        ? h(
                            TextRow,
                            { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                            safeT(t, "incidentFilled", { time: formatTime(entry.attributionFilledAt) })
                          )
                        : null
                    );
                  })
                ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "incidentFoot"))
          ),
          h(
            Section,
            { title: safeT(t, "trendTitle"), hidden: tab !== "insights" },
            trendRows.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "trendNone"))
              : h(
                  TextRow,
                  { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                  safeT(t, "trendSummary", { days: trendDays, samples: trendSamples, max: formatPct(trendMax) })
                ),
            trendRows.length === 0
              ? null
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 6 } },
                  trendRows.map((row) =>
                    h(ShareRow, {
                      key: "trend-" + String(row.at),
                      pct: typeof row.max === "number" ? row.max : 0,
                      label: safeT(t, "trendDay", { day: formatDay(row.at) }),
                      color: (typeof row.max === "number" ? row.max : 0) >= 90 ? STATE_COLORS.critical : (typeof row.max === "number" ? row.max : 0) >= 80 ? STATE_COLORS.warning : STATE_COLORS.normal,
                      size: safeT(t, "trendPeak", { pct: formatPct(row.max) }),
                      share: safeT(t, "trendActions", { count: Number(row.actions) || 0 }),
                    })
                  )
                ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "trendFoot", { days: trendDays }))
          ),
          // P1: combined forecast with explicit degradation.
          h(
            Section,
            { title: safeT(t, "forecastTitle"), hidden: tab !== "insights" },
            h(TextRow, {
              color: projection !== null && projection.available === true ? STATE_COLORS.warning : "var(--dsw-alias-label-tertiary, #8b93a1)",
            }, forecastText),
            forecastDetail !== null ? h(TextRow, null, forecastDetail) : null
          ),
          // P4: lightweight sparkline over trend.json hourly buckets.
          h(
            Section,
            { title: safeT(t, "chartTitle"), hidden: tab !== "insights" },
            h(
              "div",
              { style: { display: "flex", gap: 6, alignItems: "center" } },
              h("span", { style: { fontSize: 11, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "chartRange")),
              [["1h", "chartRangeHour"], ["24h", "chartRangeDay"], ["7d", "chartRangeWeek"]].map(([value, key]) =>
                h(
                  "button",
                  { key: value, type: "button", onClick: () => setChartRange(value), style: buttonStyle(chartRange === value) },
                  safeT(t, key)
                )
              )
            ),
            chartPath === null
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "chartEmpty"))
              : h(
                  "div",
                  { style: { position: "relative", width: "100%", height: 72, background: "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.08))", borderRadius: 6, overflow: "hidden" } },
                  h(
                    "svg",
                    { viewBox: "0 0 100 100", preserveAspectRatio: "none", width: "100%", height: "100%" },
                    chartLine(STATE_COLORS.warning, 100 - warnLine),
                    chartLine(STATE_COLORS.critical, 100 - critLine),
                    h("path", { d: chartPath, fill: "none", stroke: STATE_COLORS.normal, strokeWidth: 1, vectorEffect: "non-scaling-stroke" }),
                    chartEvents.map((b, i) =>
                      h("circle", {
                        key: "evt-" + String(i),
                        cx: (chartPoints.indexOf(b) / Math.max(1, chartPoints.length - 1)) * 100,
                        cy: Math.max(0, Math.min(100, 100 - b.avg)),
                        r: 1.5,
                        fill: STATE_COLORS.critical,
                        vectorEffect: "non-scaling-stroke",
                      })
                    )
                  )
                ),
            chartPath !== null
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "chartLegend"))
              : null
          ),
          // P1: plugin leak-suspect ranking.
          h(
            Section,
            { title: safeT(t, "suspectTitle"), hidden: tab !== "insights" },
            leakSuspects === null || leakSuspects.items === null || leakSuspects.available !== true
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "suspectEmpty"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  leakSuspects.items.filter((item) => item.score !== null).map((item) =>
                    h(
                      "div",
                      { key: String(item.key) },
                      h(TextRow, {
                        color: item.score >= 70 ? STATE_COLORS.critical : item.score >= 40 ? STATE_COLORS.warning : "var(--dsw-alias-label-secondary, #5c6570)",
                      }, safeT(t, "suspectRow", {
                        name: item.name || item.key,
                        score: item.score,
                        signal: safeT(t, "suspectSignal" + (item.dominantSignal ? item.dominantSignal.charAt(0).toUpperCase() + item.dominantSignal.slice(1) : "Unknown")),
                      })),
                      h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "suspectEvidence", {
                        retention: item.evidence && typeof item.evidence.retentionRatio === "number" ? formatPct(item.evidence.retentionRatio * 100) : "—",
                        growth: item.evidence && typeof item.evidence.attributedExternalMbPerHour === "number" ? item.evidence.attributedExternalMbPerHour : "—",
                        loop: item.evidence && typeof item.evidence.loopP99Ms === "number" ? Math.round(item.evidence.loopP99Ms) : "—",
                      }))
                    )
                  )
                )
          ),
          // P0: pre-restart diagnostic packages with one-click download.
          h(
            Section,
            { title: safeT(t, "preRestartTitle"), hidden: tab !== "diagnostics" },
            preRestart === null || !Array.isArray(preRestart.packages) || preRestart.packages.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "preRestartEmpty"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  preRestart.packages.map((pkg) =>
                    h(
                      "div",
                      { key: String(pkg.id || pkg.at), style: { display: "flex", flexDirection: "column", gap: 2 } },
                      h(TextRow, null, safeT(t, "preRestartRow", {
                        time: formatTime(pkg.at || pkg.createdAt),
                        trigger: pkg.trigger || pkg.context || "automatic-restart",
                      })),
                      h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "preRestartFiles", {
                        files: Array.isArray(pkg.files) ? pkg.files.join(", ") : "—",
                      })),
                      h(
                        "div",
                        { style: { display: "flex", flexWrap: "wrap", gap: 4 } },
                        Array.isArray(pkg.files) ? pkg.files.map((file) =>
                          h(
                            "button",
                            {
                              key: String(file),
                              type: "button",
                              onClick: () => onPreRestartDownload(pkg.id, file),
                              style: buttonStyle(preRestartBusy !== file),
                            },
                            preRestartBusy === file ? "…" : safeT(t, "preRestartDownload") + " " + String(file)
                          )
                        ) : null
                      )
                    )
                  )
                ),
            preRestartMessage !== null ? h(TextRow, null, preRestartMessage) : null
          ),
          // P2: renderer plugin-level memory reported by client plugins.
          h(
            Section,
            { title: safeT(t, "rendererSampleTitle"), hidden: tab !== "memory" },
            rendererSamples === null || !Array.isArray(rendererSamples.plugins) || rendererSamples.plugins.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "rendererSampleEmpty"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 3 } },
                  rendererSamples.plugins.slice(0, 10).map((sample, index) =>
                    h(TextRow, {
                      key: String(sample.name) + "-" + String(index),
                      color: "var(--dsw-alias-label-secondary, #5c6570)",
                    }, safeT(t, "rendererSampleRow", {
                      name: sample.name,
                      bytes: formatBytes(sample.usedBytes),
                      source: sample.source || "client-reported",
                      estimated: sample.estimated === true ? safeT(t, "rendererSampleEstimated") : "",
                    }))
                  )
                ),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "rendererSampleFoot"))
          ),
          // P3: automatic remediation statistics.
          h(
            Section,
            { title: safeT(t, "autoActionTitle"), hidden: tab !== "insights" },
            autoActions === null || autoActions.available !== true
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "autoActionNone"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  h(TextRow, null, safeT(t, "autoActionSummary", {
                    count: autoActions.count || 0,
                    escalated: autoActions.escalations || 0,
                    drop: typeof autoActions.averageDropPct === "number" ? formatPct(autoActions.averageDropPct) : "—",
                  })),
                  Array.isArray(autoActions.records) ? autoActions.records.slice(0, 8).map((entry, index) =>
                    h(TextRow, {
                      key: String(entry.at) + "-" + String(index),
                      color: "var(--dsw-alias-label-tertiary, #8b93a1)",
                    }, safeT(t, "autoActionRow", {
                      time: formatTime(entry.at),
                      type: safeT(t, "autoActionType." + String(entry.type || "unknown")),
                      drop: typeof entry.dropPct === "number" ? formatPct(entry.dropPct) : "—",
                      result: entry.escalated === true ? safeT(t, "autoActionResultEscalated") : safeT(t, "autoActionResultStopped"),
                    }))
                  ) : null
                )
          ),
          h(
            Section,
            { title: safeT(t, "pluginTitle"), hidden: tab !== "memory" },
            h(TextRow, { color: pluginEnabled ? STATE_COLORS.normal : "var(--dsw-alias-label-secondary, #5c6570)" }, safeT(t, pluginEnabled ? "pluginOn" : "pluginOff")),
            pluginEnabled && !pluginInspector ? h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "pluginInspectorMissing")) : null,
            h(
              TextRow,
              { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
              pluginSampling.enabled === true
                ? safeT(t, "pluginSamplingOn", { minutes: pluginSampling.minutes ?? 15, seconds: pluginWindowSeconds })
                : safeT(t, "pluginSamplingOff")
            ),
            h(
              TextRow,
              null,
              pluginSampling.lastSampleAt
                ? safeT(t, "pluginLastSample", { time: formatTime(pluginSampling.lastSampleAt) })
                : safeT(t, "pluginNeverSampled")
            ),
            pluginSampling.enabled === true && pluginSampling.nextSampleAt
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginNextSample", { time: formatTime(pluginSampling.nextSampleAt) }))
              : null,
            pluginSampling.pausedByPressure === true
              ? h(
                  TextRow,
                  { color: STATE_COLORS.warning },
                  safeT(t, "pluginPressurePaused", { count: Number(pluginSampling.pressureDefers) || 0 })
                )
              : null,
            Number(pluginSampling.budgetDefers) > 0
              ? h(
                  TextRow,
                  { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                  safeT(t, "pluginSamplingBudget", { count: Number(pluginSampling.budgetDefers) || 0 })
                )
              : null,
            snapshotGuardText ? h(TextRow, { color: STATE_COLORS.warning }, snapshotGuardText) : null,
            pluginSampling.lastError
              ? h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "pluginSampleFailed", { message: pluginSampling.lastError }))
              : null,
            pluginGc.applied === true
              ? h(
                  TextRow,
                  { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                  safeT(t, "pluginGc", { bytes: formatBytes(pluginGc.reclaimedBytes ?? 0), ms: Math.round(Number(pluginGc.ms) || 0) })
                )
              : null,
            typeof pluginCost.elapsedMs === "number"
              ? h(
                  TextRow,
                  { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
                  safeT(t, "pluginCost", {
                    seconds: (pluginCost.elapsedMs / 1000).toFixed(1),
                    cpuPct: formatPct(pluginCost.cpuPct),
                    commit: pluginCostCommit,
                  })
                )
              : null,
            pluginCost.intrusive === true
              ? h(TextRow, { color: STATE_COLORS.warning }, safeT(t, "pluginCostIntrusive"))
              : null,
            h(
              TextRow,
              null,
              safeT(t, "pluginTotals", {
                bytes: formatBytes(pluginTotals.totalBytes),
                native: formatBytes(pluginTotals.nativeBytes),
                rss: formatBytes(pluginTotals.rss),
                heap: formatBytes(pluginTotals.heapUsed),
              })
            ),
            h(TextRow, null, safeT(t, "pluginCore", { bytes: formatBytes(pluginTotals.coreBytes) })),
            h(
              TextRow,
              { color: "var(--dsw-alias-label-tertiary, #8b93a1)" },
              safeT(t, "pluginRadar", {
                timers: (pluginRadar.totals && pluginRadar.totals.timers) || 0,
                listeners: (pluginRadar.totals && pluginRadar.totals.listeners) || 0,
              })
            ),
            Number(pluginInventory.count) > 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginInventory", { count: pluginInventory.count }))
              : null,
            pluginAttributionBroken
              ? h(
                  TextRow,
                  { color: STATE_COLORS.warning },
                  safeT(t, "pluginAttributionOff", {
                    attributed: (pluginDebug && pluginDebug.attributed) || 0,
                    unattributed: (pluginDebug && pluginDebug.unattributed) || 0,
                  })
                )
              : null,
            pluginEntries.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginEmpty"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 5 } },
                  Number(pluginRadar.uptimeMs) > 0
                    ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginUptime", { uptime: formatAge(pluginRadar.uptimeMs) }))
                    : null,
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginHead")),
                  pluginEntries.map((row, index) =>
                    h(ShareRow, {
                      key: String(row.key || index),
                      label: (row.name || row.key || "unknown") + (row.version ? " · " + row.version : ""),
                      size: Number(row.bytes) > 0 ? formatBytes(row.bytes) : Number(row.samples) > 0 ? formatBytes(0) : "—",
                      share: Number.isFinite(row.share) ? formatPct(row.share) : "—",
                      pct: pluginMaxBytes > 0 ? ((Number(row.bytes) || 0) / pluginMaxBytes) * 100 : 0,
                      color: pluginRiskColors[row.level] || STATE_COLORS.unknown,
                      highlight: row.level === "high",
                      tag: Number(row.samples) > 0 ? safeT(t, "pluginRisk." + (row.level || "unknown")) : safeT(t, "pluginNotSampled"),
                      note:
                        typeof row.firstSeenMs === "number" && Number.isFinite(row.firstSeenMs)
                          ? safeT(t, "pluginFirstSeen", { ms: formatAge(row.firstSeenMs) })
                          : null,
                    })
                  ),
                  pluginEntries
                    .filter((row) => row.level === "high" || row.level === "medium")
                    .map((row, index) =>
                      h(
                        TextRow,
                        { key: "risk-" + String(row.key || index), color: pluginRiskColors[row.level] },
                        [
                          (Array.isArray(row.reasons) ? row.reasons : []).map((reason) => safeT(t, "pluginReason." + reason)).join(" · "),
                          row.growthBytesPerHour === null ? null : formatBytes(row.growthBytesPerHour) + "/h",
                          safeT(t, "pluginRadar", { timers: row.timers ?? 0, listeners: row.listeners ?? 0 }),
                          row.level === "high" ? safeT(t, "pluginAdvice") : null,
                        ]
                          .filter((part) => part !== null && part !== "")
                          .join(" · ")
                      )
                    ),
                  pluginEntries
                    .filter(
                      (row) =>
                        (row.level === "high" || row.level === "medium") &&
                        Array.isArray(row.top) &&
                        row.top.length > 0
                    )
                    .map((row, index) =>
                      h(
                        "div",
                        {
                          key: "sites-" + String(row.key || index),
                          style: { display: "flex", flexDirection: "column", gap: 2, paddingLeft: 10, paddingTop: 2 },
                        },
                        h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginSites", { name: row.name || row.key || "unknown" })),
                        row.top.slice(0, 3).map((site, siteIndex) =>
                          h(
                            TextRow,
                            { key: "site-" + String(siteIndex), color: "var(--dsw-alias-label-secondary, #5c6570)" },
                            (site.file ? site.file + (site.line === null || site.line === undefined ? "" : ":" + site.line) : "—") +
                              " · " +
                              String(site.functionName || "?") +
                              " · " +
                              formatBytes(Number(site.bytes) || 0)
                          )
                        )
                      )
                    )
                ),
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
              h(
                "button",
                {
                  type: "button",
                  disabled: !pluginEnabled || !pluginInspector || pluginBusy.kind !== null || heavyBlocked,
                  onClick: onPluginSample,
                  title: heavyBlocked ? safeT(t, "pluginPressureBlocked") : pluginInspector ? "" : safeT(t, "pluginInspectorMissing"),
                  style: buttonStyle(pluginEnabled && pluginInspector && pluginBusy.kind === null && !heavyBlocked),
                },
                pluginBusy.kind === "sample" ? safeT(t, "pluginSampling", { seconds: pluginWindowSeconds }) : safeT(t, "pluginSample")
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: !pluginEnabled || !pluginInspector || pluginBusy.kind !== null || heavyBlocked,
                  onClick: onPluginExport,
                  title: heavyBlocked ? safeT(t, "pluginPressureBlocked") : "",
                  style: buttonStyle(pluginEnabled && pluginInspector && pluginBusy.kind === null && !heavyBlocked),
                },
                safeT(t, "pluginExport")
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: !pluginEnabled || pluginBusy.kind !== null || snapshotBlocked,
                  onClick: onPluginSnapshot,
                  title: snapshotGuardText || (heavyBlocked ? safeT(t, "pluginPressureBlocked") : ""),
                  style: buttonStyle(pluginEnabled && pluginBusy.kind === null && !snapshotBlocked),
                },
                pluginBusy.kind === "snapshot" ? safeT(t, "pluginSnapshotRunning") : safeT(t, "pluginSnapshot")
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: !pluginEnabled || pluginBusy.kind !== null || heavyBlocked,
                  onClick: onPluginSnapshotDiff,
                  title: heavyBlocked ? safeT(t, "pluginPressureBlocked") : "",
                  style: buttonStyle(pluginEnabled && pluginBusy.kind === null && !heavyBlocked),
                },
                pluginBusy.kind === "diff" ? safeT(t, "pluginSnapshotDiffRunning") : safeT(t, "pluginSnapshotDiff")
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: bundleBusy,
                  onClick: onBundle,
                  style: buttonStyle(!bundleBusy),
                },
                bundleBusy ? safeT(t, "bundleBusy") : safeT(t, "bundle")
              )
            ),
            pluginBusy.message ? h(TextRow, null, pluginBusy.message) : null,
            pluginDiff
              ? h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 4 } },
                  h(TextRow, null, safeT(t, "pluginDiffTitle")),
                  h(
                    TextRow,
                    { color: "var(--dsw-alias-label-secondary, #5c6570)" },
                    safeT(t, "pluginDiffSummary", {
                      older: formatBytes(pluginDiff.olderBytes),
                      newer: formatBytes(pluginDiff.newerBytes),
                      olderNodes: pluginDiff.olderNodes,
                      newerNodes: pluginDiff.newerNodes,
                      ms: pluginDiff.elapsedMs ?? 0,
                    })
                  ),
                  Array.isArray(pluginDiff.top) && pluginDiff.top.length > 0
                    ? pluginDiff.top.map((row, index) =>
                        h(
                          TextRow,
                          { key: "diff-" + String(index) },
                          safeT(t, "pluginDiffRow", {
                            name: row.name,
                            older: formatBytes(row.olderBytes),
                            newer: formatBytes(row.newerBytes),
                            delta: (Number(row.deltaBytes) >= 0 ? "+" : "") + formatBytes(Math.abs(Number(row.deltaBytes) || 0)),
                            olderCount: row.olderCount,
                            newerCount: row.newerCount,
                          })
                        )
                      )
                    : h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginDiffEmpty")),
                  h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginDiffFoot"))
                )
              : null,
            bundleMessage ? h(TextRow, null, bundleMessage) : null,
            pluginReloadCount > 0
              ? h(TextRow, { color: "var(--dsw-alias-label-secondary, #5c6570)" }, safeT(t, "pluginReloads", { count: pluginReloadCount }))
              : null,
            pluginReloads.map((entry, index) =>
              h(
                TextRow,
                { key: "reload-" + String(index), color: STATE_COLORS.unknown },
                safeT(t, "pluginReload", {
                  name: entry.name || entry.key || "unknown",
                  time: formatTime(entry.resolvedAt ?? entry.at),
                  delta:
                    typeof entry.retainedBytes === "number"
                      ? (entry.retainedBytes >= 0 ? "+" : "") + formatBytes(Math.abs(entry.retainedBytes))
                      : "—",
                  before: typeof entry.beforeBytes === "number" ? formatBytes(entry.beforeBytes) : "—",
                  after: typeof entry.afterBytes === "number" ? formatBytes(entry.afterBytes) : "—",
                })
              )
            ),
            pluginOpenReloads.map((entry, index) =>
              h(
                TextRow,
                { key: "reload-open-" + String(index), color: STATE_COLORS.unknown },
                safeT(t, "pluginReloadOpen", { name: entry.name || entry.key || "unknown" })
              )
            ),
            pluginEntries.some((row) => typeof row.firstSeenMs === "number" && Number.isFinite(row.firstSeenMs))
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginFirstSeenNote"))
              : null,
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "pluginFoot")),
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "bundleNote"))
          ),
          signals === null || status.signals === undefined
            ? null
            : h(
                Section,
                { title: safeT(t, "signalsTitle"), hidden: tab !== "memory" },
                typeof signalLoop.p99Ms === "number"
                  ? h(TextRow, null, safeT(t, "signalsLoop", {
                      p99: Number(signalLoop.p99Ms).toFixed(1),
                      mean: Number(signalLoop.meanMs ?? 0).toFixed(1),
                      max: Number(signalLoop.maxMs ?? 0).toFixed(1),
                    }))
                  : h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "signalsLoopNone")),
                typeof signalHandles.total === "number"
                  ? h(
                      TextRow,
                      null,
                      safeT(t, "signalsHandles", {
                        total: signalHandles.total,
                        trend:
                          typeof signalHandles.trend === "number"
                            ? (signalHandles.trend >= 0 ? "+" : "") + String(signalHandles.trend)
                            : "—",
                        types:
                          signalHandleTypes.length === 0
                            ? "—"
                            : signalHandleTypes
                                .map((entry) => (entry.type ?? entry.name ?? "?") + " " + (entry.count ?? 0))
                                .join(" · "),
                      })
                    )
                  : h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "signalsHandlesNone")),
                Number(signalWarnings.total) > 0
                  ? h(
                      TextRow,
                      { color: STATE_COLORS.warning },
                      safeT(t, "signalsWarnings", {
                        total: signalWarnings.total,
                        names:
                          signalWarningNames.length === 0
                            ? "—"
                            : signalWarningNames
                                .map((entry) => (entry.name ?? "?") + " ×" + (entry.count ?? 0))
                                .join(" · "),
                      })
                    )
                  : h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "signalsWarningsNone")),
                Number(signalUncaught.total) > 0
                  ? h(TextRow, { color: STATE_COLORS.critical }, safeT(t, "signalsUncaught", { total: signalUncaught.total }))
                  : null,
                h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "signalsFoot"))
              ),
          h(
            Section,
            { title: safeT(t, "resumeTitle"), hidden: tab !== "diagnostics" },
            h(TextRow, { color: resumeEnabled ? STATE_COLORS.normal : "var(--dsw-alias-label-secondary, #5c6570)" }, safeT(t, resumeEnabled ? "resumeOn" : "resumeOff")),
            resume.hostAutoResume === true
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "resumeHostNative"))
              : null,
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "resumeRule", {
              max: resume.maxAttempts ?? 2,
              window: formatDuration(resume.windowMs ?? 12 * 60 * 60 * 1000),
            })),
            h(TextRow, null, resume.lastScanAt ? safeT(t, "resumeLastScan", { time: formatTime(resume.lastScanAt) }) : safeT(t, "resumeNever")),
            resumeScanMessage ? h(TextRow, null, resumeScanMessage) : null,
            h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "resumeLedger")),
            resumeLedger.length === 0
              ? h(TextRow, { color: "var(--dsw-alias-label-tertiary, #8b93a1)" }, safeT(t, "resumeLedgerEmpty"))
              : h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 3 } },
                  resumeLedger.map((entry, index) =>
                    h(
                      TextRow,
                      { key: String(entry.sessionId) + "-" + String(index) },
                      safeT(t, "resumeLedgerItem", {
                        session: shortId(entry.sessionId),
                        turn: entry.lastTurn ?? "—",
                        cause: entry.lastCause === "child" ? safeT(t, "resumeCauseChild") : safeT(t, "resumeCauseSelf"),
                        attempts: entry.attempts ?? 0,
                        time: formatTime(entry.at),
                      })
                    )
                  )
                )
          )
        ),
        h(Disclosure, { t, gatePct: typeof thresholds.restartGatePct === "number" ? thresholds.restartGatePct : 20 })
      );
    }

    // Session panel activity: the same status the card polls, condensed into one
    // always-live row so the reader sees commit pressure next to the session.
    function panelStateText(t, status) {
      const state = stateKey(status);
      const pressure = pressureOf(status) || {};
      const pct = typeof pressure.pct === "number" ? formatPct(pressure.pct) : null;
      const available = typeof pressure.availableCommit === "number" ? formatBytes(pressure.availableCommit) : "—";
      if (pct === null) return safeT(t, "panelUnknown");
      const key = state === "critical" ? "panelCritical" : state === "warning" ? "panelWarning" : "panelLine";
      let text = safeT(t, key, { pct, available });
      const eta = status && status.eta;
      if ((state === "warning" || state === "critical") && eta && eta.available === true) {
        const minutes = Number(eta.etaMinutes);
        if (Number.isFinite(minutes) && minutes > 0) {
          text += safeT(t, "panelEta", { minutes: Math.max(1, Math.round(minutes)) });
        }
      }
      return text;
    }

    function panelItemStatus(status) {
      const state = stateKey(status);
      if (state === "critical") return "attention";
      if (state === "warning") return "running";
      return "inactive";
    }

    function panelItems(t, status) {
      if (status === null || typeof status !== "object") return [];
      return [
        {
          id: "pressure",
          status: panelItemStatus(status),
          text: panelStateText(t, status),
          time: null,
          action: { kind: "expand" },
        },
      ];
    }

    function PanelGlyph() {
      return h(
        "svg",
        { width: 16, height: 16, viewBox: "0 0 64 64", fill: "none", "aria-hidden": "true", style: { display: "block" } },
        // 看门狗版 tab 图标：内存曲线爬升 + 警戒阈值线 + 狗头轮廓 + 采样脉冲
        h("rect", { x: 4, y: 4, width: 56, height: 56, rx: 12, stroke: "currentColor", strokeWidth: 2 }),
        h("polyline", {
          points: "14,44 20,43 26,42 32,38 38,30 44,22 50,18",
          stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round",
        }),
        h("line", { x1: 14, y1: 26, x2: 50, y2: 26, stroke: "currentColor", strokeWidth: 1.2, strokeDasharray: "3 2", opacity: 0.7 }),
        h("circle", { cx: 42, cy: 24, r: 2.6, fill: "currentColor" }),
        h("path", {
          d: "M22 16 L18 12 L20 18 C20 18 24 20 28 18 L32 14 L36 18 C40 20 44 18 44 18 L46 12 L42 16",
          stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round",
        }),
        h("circle", { cx: 26, cy: 19, r: 1.6, fill: "currentColor" }),
        h("circle", { cx: 38, cy: 19, r: 1.6, fill: "currentColor" }),
        h("polyline", {
          points: "14,52 22,52 25,48 28,55 31,52 50,52",
          stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", opacity: 0.8,
        })
      );
    }

    function PanelDrawer(props) {
      const t = props.t;
      const guard = useGuardStatus();
      const status = guard.status;
      const attribution = status && status.attribution ? status.attribution : null;
      const groups = attribution && Array.isArray(attribution.groups) ? attribution.groups.slice(0, 4) : [];
      const advice = status && status.advice && Array.isArray(status.advice.items) ? status.advice.items : [];
      const rows = [];
      if (groups.length === 0) {
        rows.push(h(TextRow, { key: "empty" }, safeT(t, "panelDrawerEmpty")));
      } else {
        for (const group of groups) {
          const groupName = group && typeof group.name === "string" ? group.name : "?";
          const bytes = formatBytes(group && typeof group.bytes === "number" ? group.bytes : Number(group && group.bytes) || 0);
          const count = Number(group && group.count);
          rows.push(
            h(
              TextRow,
              { key: groupName + "-" + String(count) },
              Number.isFinite(count) && count > 1
                ? safeT(t, "panelDrawerGroupCount", { name: groupName, bytes, count })
                : safeT(t, "panelDrawerGroup", { name: groupName, bytes })
            )
          );
        }
      }
      const first = advice.length > 0 ? advice[0] : null;
      const adviceText = first && typeof first.text === "string" ? first.text : "";
      if (adviceText.length > 0) rows.push(h(TextRow, { key: "advice" }, safeT(t, "panelDrawerAdvice", { text: adviceText })));
      return h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 3, padding: "2px 0 0" } },
        h("div", { style: { fontSize: 12, fontWeight: 500, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "panelDrawerTitle")),
        ...rows
      );
    }

    // 打开插件页：优先使用 DSH 的 pluginNavigation，不可用时退到插件列表 hash，
    // 两者都不可用时返回 false 并提示用户，避免按钮点了没反应。
    function openGuardBundle(ctx) {
      try {
        const nav = typeof ctx.reflect?.get === "function" ? ctx.reflect.get("pluginNavigation", false) : null;
        if (nav && typeof nav.openBundle === "function") {
          nav.openBundle("dsh-memory-watchdog");
          return true;
        }
      } catch {}
      try {
        if (typeof window !== "undefined" && window.location) {
          window.location.hash = "#/plugins";
          return true;
        }
      } catch {}
      return false;
    }

    function GeneralStatusRow(props) {
      const t = props.t;
      const guard = useGuardStatus();
      const status = guard.status;
      const autoRestart = (status && status.autoRestart) || {};
      const resume = (status && status.resume) || {};
      const toggle = (on) => safeT(t, on === true ? "toggleOn" : "toggleOff");
      const line = status === null ? safeT(t, "loading") : panelStateText(t, status);
      const [openHint, setOpenHint] = useState(null);
      const onOpen = () => {
        if (typeof props.onOpen !== "function") return;
        const ok = props.onOpen();
        setOpenHint(ok === false ? safeT(t, "openPanelFallback") : null);
      };
      return h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 2, padding: "2px 0" } },
        h("div", { style: { fontSize: 13, fontWeight: 500 } }, safeT(t, "generalRowTitle")),
        h("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, line),
        h(
          "div",
          { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } },
          safeT(t, "generalRowMeta", { restart: toggle(autoRestart.enabled), resume: toggle(resume.enabled) })
        ),
        typeof props.onOpen === "function"
          ? h(
              "button",
              {
                type: "button",
                onClick: onOpen,
                title: safeT(t, "openPanelHint"),
                style: { alignSelf: "flex-start", marginTop: 2, font: "inherit", fontSize: 12, padding: "4px 10px", borderRadius: "var(--dsw-radius-md, 8px)", border: "1px solid var(--dsw-alias-border-l2, #e5e7eb)", background: "transparent", color: "var(--dsw-alias-label-primary, #1f2328)", cursor: "pointer" },
              },
              safeT(t, "openPanel")
            )
          : null,
        openHint
          ? h(
              "div",
              { role: "status", style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } },
              openHint
            )
          : null
      );
    }

    // 设置页（settings.section）左侧导航里的完整内存守护面板。
    function GuardSettingsSection(props) {
      const t = props.t || ((key) => key);
      return h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 12, maxWidth: 860 } },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 2 } },
          h(
            "div",
            { style: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" } },
            h("div", { style: { fontSize: 15, fontWeight: 600 } }, safeT(t, "title")),
            h("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "version", { version: "0.14.3" })),
            h(
              "a",
              {
                href: GITHUB_URL,
                target: "_blank",
                rel: "noreferrer noopener",
                title: safeT(t, "githubHint"),
                style: { marginLeft: "auto", fontSize: 12, color: "var(--dsw-alias-label-secondary, #5c6570)" },
              },
              safeT(t, "githubLabel")
            )
          ),
          h("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-tertiary, #8b93a1)" } }, safeT(t, "settingsIntro"))
        ),
        h(GuardCard, { t, hideTitle: true })
      );
    }

    const name = "dsh-memory-watchdog-client";
    const inject = ["slots", "locale"];

    function apply(ctx) {
      try {
        const namespace = "settings.memory-watchdog";
        ctx.effect(() => ctx.locale.register(namespace, { zh: zhCopy, en: enCopy }), "dsh-memory-watchdog: settings copy");
        const t = ctx.locale.bind(namespace);

        ctx.slots.inject("settings.section", () =>
          ctx.slots.register(
            {
              name: "settings.section",
              id: "dsh-memory-watchdog",
              order: 50,
              label: () => safeT(t, "settingsNav"),
              locale: namespace,
              inject: () => ({ t }),
            },
            (ownerProps = {}) => h(GuardSettingsSection, { t: ownerProps.t || t })
          )
        );

        ctx.slots.inject("shell.overlay", () =>
          ctx.slots.register(
            {
              name: "shell.overlay",
              id: "dsh-memory-watchdog.overlay",
              locale: namespace,
              inject: () => ({ t }),
            },
            (ownerProps = {}) => h(GuardOverlay, { t: ownerProps.t || t })
          )
        );

        // 0.3.0 Session panel: one live row summarising commit pressure.
        ctx.slots.inject("conversation.session.panel.activity.icon", () =>
          ctx.slots.register(
            {
              name: "conversation.session.panel.activity.icon",
              key: "dsh-memory-watchdog",
              locale: namespace,
              inject: () => ({ t }),
            },
            () => h(PanelGlyph, null)
          )
        );

        ctx.slots.inject("conversation.session.panel.activity.item.content", () =>
          ctx.slots.register(
            {
              name: "conversation.session.panel.activity.item.content",
              key: "dsh-memory-watchdog",
              locale: namespace,
              inject: () => ({ t }),
            },
            (ownerProps = {}) => (ownerProps.itemId === "pressure" ? h(PanelDrawer, { t }) : null)
          )
        );

        // 旧版入口（设置·通用里的摘要行）不再注册，完整面板改由上方 settings.section 承载。
        if (false) ctx.slots.inject("settings.general.item", () =>
          ctx.slots.register(
            {
              name: "settings.general.item",
              id: "dsh-memory-watchdog.general",
              order: 200,
              locale: namespace,
              inject: () => ({ t }),
            },
            (ownerProps = {}) =>
              h(GeneralStatusRow, {
                t: ownerProps.t || t,
                onOpen: () => openGuardBundle(ctx),
              })
          )
        );

        if (typeof ctx.inject === "function") {
          ctx.inject(["sessionPanelActivities"], (scope) => {
            if (!scope || typeof scope.sessionPanelActivities?.register !== "function") return;
            scope.effect(
              () =>
                scope.sessionPanelActivities.register({
                  id: "dsh-memory-watchdog",
                  order: 180,
                  uncounted: true,
                  title: () => safeT(t, "activityTitle"),
                  observe: () => {
                    let cachedStatus = null;
                    let cachedRevision = -1;
                    let cached = [];
                    return {
                      getSnapshot: () => {
                        const localeSnapshot =
                          typeof ctx.locale.getSnapshot === "function" ? ctx.locale.getSnapshot() : null;
                        const revision = localeSnapshot && Number.isFinite(localeSnapshot.revision) ? localeSnapshot.revision : 0;
                        if (cachedStatus !== poll.status || cachedRevision !== revision) {
                          cachedStatus = poll.status;
                          cachedRevision = revision;
                          cached = panelItems(t, poll.status);
                        }
                        return cached;
                      },
                      subscribe: (listener) => {
                        const offs = [subscribe(listener)];
                        if (typeof ctx.locale.subscribe === "function") offs.push(ctx.locale.subscribe(listener));
                        return () => {
                          for (const off of offs) {
                            try {
                              off();
                            } catch {}
                          }
                        };
                      },
                    };
                  },
                }),
              "dsh-memory-watchdog: session panel activity"
            );
          });
        }
      } catch (error) {
        console.error("[dsh-memory-watchdog] client UI failed to load (host monitoring is unaffected):", error);
      }
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.name = name;
    exports.buildDiagnostics = buildDiagnostics;

    return module.exports;
  },
});
