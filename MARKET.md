# DSH Memory Guard — Market 说明

## 一句话

Windows 提交内存看门狗：持续监控、给出**谁在吃内存**的归因、分页文件只读建议与 7 天崩溃时间线；**自动重启默认关闭**、**崩溃后自动续接默认关闭**；还能把 Host 进程内的堆分配**按插件**归因，给出每个插件的内存排名与泄漏风险分级，并支持 14 天长期趋势、一键诊断包、两次堆快照的差异对比、0–100 健康评分与合并后的建议清单、崩溃后自动解析的 Crashpad 转储与 Markdown 事故报告，以及「提交里没落到进程」的无主内存拆解。

## 基本信息

| 项 | 内容 |
| --- | --- |
| 插件名 | `dsh-memory-watchdog` |
| 显示名 | DSH Memory Guard / DSH 内存守护 |
| 支持平台 | Windows x64 |
| DSH 版本 | `>=0.2.0-rc.1 <0.4` |
| 默认状态 | 监控 / 归因 / 时间线 / 插件内存雷达 / 周期采样 / 黑匣子 / 运行时信号 / 长期趋势 / 堆与外部内存预警 / 健康评分 / 建议清单 / 渲染进程堆总量开启；自动重启、崩溃续接**关闭** |
| 网络 | 无网络请求、无遥测 |
| 安装依赖 | 无服务、无计划任务、无原生 addon、无安装脚本 |

## 功能

- 每 5 秒采样 Windows commit charge、commit limit、物理内存与可用量，本机单次约 7 ms。
- **会话面板常驻行**：DSH 0.3.0 起在 Session panel 里显示一行实时提交内存，预警/危险时进入 Session island，展开可看按程序合并的归因与首要建议；设置 → 通用另有一行摘要，同时显示自动重启与崩溃续接的开关状态。
- **`/memory` 命令**：输入框直接触发、不经过模型，返回提交使用率、可用量、危险线 ETA、前 3 名程序与第一条建议。
- 连续样本确认（默认 3 个）+ 迟滞；显示已提交、上限、百分比、可用 commit、物理内存、Host RSS、冷却与最近重启记录。
- **阈值可配**：预警 / 危险百分比、危险可用量、确认样本数、冷却分钟、重启门限占比，全部即时生效并带范围夹取。
- **提交内存归因**：每 30 秒统计 DSH 进程树占系统提交的比例，以及按程序名聚合的 Top 5 占用（一个程序一行，可展开看每个 PID），只读，不使用 WMI/CIM。
- **到达危险线的预计时间**：10 分钟滚动窗口最小二乘拟合当前增速，在胶囊、摘要浮层、面板与预警 toast 上给出「约 N 分钟到危险线」；只在持续上涨时给，尖峰、慢速与超过一天的预测都不显示。
- **增长盯梢（单进程 + 程序合计）**：单进程 Top 10 与「一个程序全部进程合计」两条线共用 5 分钟窗口与 `residentGrowMb`（默认 512 MiB）；程序至少 2 个进程才参与，程序级点名后 30 分钟内不再重复该程序的单进程告警——Chrome ×32 每个只涨几百兆、合起来翻倍也能看见。
- **事故现场归因快照**：进入预警/危险时把那一刻的提交数值、DSH 占比与占用最高的程序写进 `incidents.json`（保留最近 10 条），面板「事故现场」按时间倒序展示；样本超 2 分钟先标 `stale` 再后台补采，不编结论。
- **遗留进程检测**：启动约 20 秒后扫一次「安装目录下、不在当前进程树、启动早于本次 Host、父链断在已消失 PID」的 DSH 进程，可逐个手工结束；结束前重新核对 PID、镜像名、精确创建时间与进程树，第二份仍在运行的 DSH 不会被列出。
- **无主内存拆解**：归因探针把所有可读进程的 `PrivateUsage` 相加，用提交减去它，得到「没落到进程头上」的部分；同一次 `GetPerformanceInfo` 还读内核分页池、非分页池与系统缓存，面板给出四档判断（进程可解释 / 驱动 / 缓存 / 其他）。共享页文件段与无权读取的进程也计入「其余」，不当作罪名；预警/危险时若其余 ≥1 GiB，建议清单会多一条指向该节。不新增探针、不开新句柄。
- **崩溃后自动解析 + Markdown 事故报告**：崩溃时间线发现崩溃数上升时后台自动扫一次 Crashpad（至少间隔 5 分钟，不轮询），面板可一键下载事故报告——把压力快照（含 ETA）、无主内存、转储、Windows 崩溃记录、事故现场、当前归因与建议合成一份人可读的 Markdown；诊断包里也带同一份（逐行存放，避免截断）。没有转储也没有崩溃记录时**不生成空报告**，只显示原因与提示。
- **设置页 GitHub 入口**：卡片标题行带 GitHub 图标与仓库链接，点开即到源码 / Issue / Star 页。
- **压力退让**：提交内存危险时自动暂停插件堆采样，手动采样/导出/快照返回 `pressure-critical` 并置灰按钮；恢复后约一分钟补一次，只停会自己加提交内存的堆操作。
- **重启门限（默认 20%）**：DSH 不是主要占用者、或归因数据缺失/过期时**不重启**（fail closed），避免白重启一次。
- **分页文件只读建议**：检测没有分页文件、提交上限只比物理内存多不到 2 GiB、分页文件全在系统盘等情形；插件**不改任何系统设置**。
- **崩溃时间线**：最近 7 天的 DSH `crash-*.log`（renderer OOM / host 退出 / 启动失败）、Windows 系统日志 2004 / 26 / 41 事件，以及应用日志 1000 / 1001 / 1002（会解析出故障模块与异常码，列表项带 `[模块名]`）；同一事故的多份日志自动合并。
- **事件历史与导出**：保留最近 50 条事件，面板可见、一键导出 JSON、一键复制脱敏诊断文本（不含日志正文与完整会话 id）。
- 页面内 toast 与右下角状态胶囊提示预警、危险、恢复、错误与设置变更；点击胶囊就地展开摘要浮层（压力、动作、能力自检、活动检测、DSH 占比与门限结论、占用最高的进程），Esc 或点外部收起；DSH 未提供系统通知 API，因此**不提供系统级通知**。
- 开启自动重启后：危险压力下等待任务空闲，连续 3 次空闲检查 + 1.5 秒宽限期；忙碌时最多每 5 分钟提醒一次。
- 冷却可配（默认 30 分钟），持久化；每个 critical episode 最多尝试一次；失败不自动重试。
- **崩溃后自动续接（默认关闭）**：只续 `interrupted` 的 turn，`aborted`（你手动停止）永不续；12 小时窗口、20 秒静置、每会话每小时最多 2 次；requestId 可推导所以重复扫描不会二次注入；子代理被打断时只唤醒父会话一次。
- **插件内存（按插件归因）**：启动时扫当前 profile 的 `node_modules` 列出所有 `package.json` 带 `dsh` 字段的插件（带版本），所以装了什么一目了然；零开销雷达统计每个插件注册的定时器与监听器，周期采样（默认开，每 15 分钟抓 20 秒窗口，启动约 45 秒后先跑一次基线）按 `node_modules/<包名>` 排名分配字节、占比与每小时增长，超过阈值判 high/medium 并给出「只重载该插件」的建议；high/medium 可下钻到前三个热点分配点（`文件:行 · 函数 · 字节`），每次采样前先强制 GC，所以增长只算真正存活的对象；面板可手动采样、导出 `.heapprofile`、写堆快照。
- **采样自监控**：每个堆采样窗口记录真实耗时、`process.cpuUsage()` 差值与提交内存前后变化；CPU >60% 或 commit 增长 ≥256 MiB 会标 `intrusive` 并提示「这次采样可能影响了结果」，正常时也显示一行采样开销。
- **插件首次注册时刻**：雷达第一次看到某个包注册定时器或监听器时记时间戳，配合宿主启动时刻算出「启动后多久首次注册」显示在插件行下面（这是首次可见注册时刻，不是精确加载耗时）。
- **热重载 A/B**：插件在插件管理器里停用再启用（或开发时热重载）时，记录卸载前后的字节并算出「保留字节差」；重载后回到原值说明干净，越重载越大说明该插件有泄漏。
- **黑匣子**：每 4 秒把一行压力样本写进 `blackbox.json`（只留最近约 48 秒），崩溃/重启后立即展示「上次运行最后 60 秒」的曲线，不用等事故重演。
- **崩溃前黑匣子归并**：崩溃条目若落在上次运行黑匣子尾部 ±2 分钟内，条目直接挂上最多 12 个点（提交占用、堆、外部内存），在条目下展开即看崩溃前那几十秒，不用再去翻文件。
- **崩溃 OOM 三分类**：按尾部末点自动标注 `oom-heap`（堆使用率 ≥95%）、`oom-external`（`external + arrayBuffers` ≥1 GiB 且占 RSS ≥50%）、`oom-system`（提交占用 ≥90%）；三者都不满足就不标注，不会把普通崩溃说成 OOM。
- **堆接近上限与外部内存增长预警**：每次采样顺带记录 `heapTotal` / `external` / `arrayBuffers`；堆使用率连续 3 个样本 ≥90% 提示一次（<85% 才复位），`external + arrayBuffers` 速率 ≥200 MB/h 且跨度 ≥30 分钟提示一次（<100 MB/h 复位）。两者都只提示，不降级、不触发重启。
- **运行时信号**：进程警告按名字计数（`MaxListenersExceededWarning` 这类会越滚越多）、活动句柄总数与一分钟变化、事件循环延迟 p99/均值/峰值；只读计数，不拦截、不改变进程行为。
- **长期趋势（14 天）**：每次采样按本地时间丢进小时桶（计数、总和、最高值、一份 2% 宽的定长直方图、动作与预警计数），存在 `trend.json`，每 10 分钟滚动写一次；面板显示最近 7 天每天的最高占用与动作次数。直方图让 p50/p95 能算出来，而磁盘上不留任何原始样本——这是它敢保留 14 天的原因。
- **诊断包（一键下载）**：单个 JSON 附件，含状态摘要、最近 50 条事件、`trend.json`、`plugin-memory.json`、`blackbox.json`、`capability.json`；打包前整个 payload 过脱敏层（`C:\Users\<name>` / `/Users/<name>` / `/home/<name>` → `~`，session id 只留前 8 位）。**不含**堆采样、堆快照与日志正文——堆文件里是原始堆内容，脱敏救不了它，包里 `bundle.excluded` 字段把这条明写出来。
- **堆快照对比**：插件区多一个「对比最近两次快照」按钮，读取最近两份 `.heapsnapshot` 的 `snapshot` 段与 `nodes`，按构造器名汇总 `self_size`，列出变化最大的 10 个，形如 `Map · 4.0 MiB → 6.0 MiB（+2.0 MiB）· 12 → 18 个`，并给出总字节差与节点差；同一时间只允许一份对比，不足两份会明确提示。按 1 MiB 分块流式读取，文件上限 1.5 GiB、节点上限 4000 万、超时 120 秒。
- **健康评分（0–100）**：由六项加权合成——提交内存压力 30、提交内存增长 20、崩溃次数 15、插件内存 15、事件循环 p99 延迟 10、渲染进程堆 10；等级为良好 ≥90 / 一般 ≥75 / 偏差 ≥50 / 很差。面板顶部先列「主要扣分项」，再摊开全部六项的权重、扣分与原始数值，每扣一分都能追到具体读数；**没数据不算扣分**（探针未跑、采样过期、插件雷达关闭、渲染进程未上报都标「无数据」并计 0 分扣分），增长项还要至少两个有效小时桶且跨度 ≥30 分钟才下结论。
- **建议清单**：把分页文件建议、压力状态、重启门限结论、插件高占用、堆接近上限、外部内存增长、崩溃次数、事件循环延迟、进程警告、程序合计增长、进程增长、无主内存、渲染进程堆共十三路来源合成一张有序表，每条带「为什么」和「怎么做」，并标明是**只读建议**还是**可执行动作**；上限 8 条，超出的注明还有几条被折叠。分页文件建议改由这里独渲染，面板上不会重复出现同一句。
- **渲染进程堆总量**：renderer 的堆 Host 读不到，由 client 读 `performance.memory` 后经 `POST /api/memory-watchdog.renderer` 上报，面板显示「已用 / 上限」。**这是总量不是插件级归因**——renderer 里哪个插件占多少本插件看不到，也不做。上报 30 秒节流，120 秒无新读数则保留最后数值但标为不可用（不会跳成 0）；单次读数超 64 GiB 拒收，浏览器无 `performance.memory` 记为「不支持」，且这是持久状态不会随时间变成「过期」。
- **崩溃转储（Crashpad，崩溃后自动解析）**：崩溃数上升时后台自动扫一次（至少间隔 5 分钟），手动按钮照常可用；走 `POST /api/memory-watchdog.minidump`，扫 `%LOCALAPPDATA%\@deepseek-ai\dsh-desktop\Crashpad\reports\*.dmp`，只解析文件头、模块列表、内存信息表与异常流，给出崩溃码（如 `STATUS_NO_MEMORY`）、线程、按大小排序的前 5 个模块与内存区间统计；**绝不读完整内存流，也不写、改、删任何文件**。单个 dump 超 512 MiB 跳过，单次最多 5 份，同一时间只允许一次扫描，坏一份不影响其余。本机实测 DSH 未启用 Crashpad，因此通常显示「没找到目录」。
- **归因按程序名分组**：Top 5 一行一个程序（可展开看每个 PID 及其字节数），不再是一行一个 PID，进程多的时候能一眼看出是哪个程序在涨。
- 采集输出有界解析；畸形数据、进程退出与 stderr 可见；异常重启使用有上限退避。
- 重启使用两阶段交接；未收到 `go`、Host 提前退出或用户取消时，helper 不结束任何进程。
- 旧实例未退出或端口未释放时**不拉起**新实例；新实例未在限定时间内监听原端口时本次重启记为失败，不会误报成功。

## 开启自动重启的明示代价

- 重启对象是**整个 DSH Desktop**（Electron 主进程及其全部子进程），不是只刷新界面。
- **可能丢失未发送的草稿**。
- 交接**绕过 Electron 壳的原生退出确认框**；profile/会话数据仍由 Host 的优雅 shutdown 落盘。
- 若提交内存压力来自其他软件，**重启可能无效**（重启门限即为应对此情形）。
- 冷却期内最多一次；重启过程可能持续数十秒，期间 DSH Desktop 不可用。
- 开启崩溃续接后，插件会**代你向会话注入消息**并让 agent 继续执行，续接的 turn 拥有该会话原有工具与权限。
- 不承诺防止 OOM、闪退或数据丢失。

## 权限行为

- 以隐藏窗口运行固定系统路径的 Windows PowerShell 采集只读信息；仅在单次进程内使用 `-ExecutionPolicy Bypass`，**不永久修改**执行策略。
- 日常采集用四个 PowerShell 资源，全部只读：性能计数、进程 commit 归因、分页文件与提交上限、崩溃日志（`Get-WinEvent`）。全部脚本都不用 WMI、CIM 或 `wmic`。
- 读取目标进程可执行文件路径、创建时间、命令行并校验 Host/Electron 主进程父子关系。
- 仅在交接时处理已校验身份的 Electron 主进程、Host 及事先记录的相同 executable 子进程；不使用宽泛 `taskkill /IM`，不按内存占用结束无关软件。
- 崩溃续接只调用 DSH `sessionController` 的 `list` / `inspect` / `prompt`（`mode: 'queue'`），不使用任何进程创建 API。
- 插件内存采样只在本进程内通过 `node:inspector` 的 `HeapProfiler` 读分配栈，不 attach 外部进程、不开调试端口；导出的 profile 与快照只写 `$DSH_HOME/memory-watchdog/`。
- 通过 DSH 带认证的 `connection.fetch` 暴露状态 / 事件 / 取消 / 续接 / 插件内存 / 采样 / 导出 / 堆快照 / 快照对比 / 诊断包 / 渲染进程堆上报 / 崩溃转储解析共 12 个接口；响应禁止缓存；客户端不能传入 PID、路径、命令行、脚本路径或 helper 参数，也不能改配置。
- 数据仅写入 `$DSH_HOME/memory-watchdog/`（默认 `~/.dsh/memory-watchdog/`），不发起网络请求。

## 资源开销

- 常驻采集 PowerShell：工作集约 62–70 MB，commit 约 49 MB。
- 归因一轮约 1.9 s（每 30 秒）、分页信息约 1.8 s（每 5 分钟）、崩溃时间线约 1.6 s（每 10 分钟）；都是短命进程，用完即退。
- helper 只在真正交接时启动，不常驻。
- 插件内存雷达是纯 JS 计数，开销接近零；堆采样只在窗口内记录、窗口结束聚合一次（采样间隔 32768 字节，V8 默认值）；写堆快照是同步操作，实测占用约为堆的 12 倍，堆超过 768 MiB 或预计占用超过可用提交时直接拒绝并置灰按钮。
- 黑匣子每 4 秒原子写一个几百字节的小文件；运行时信号每 5 秒读一次直方图与句柄列表，开销可忽略。
- 长期趋势每 10 分钟滚动写一次 `trend.json`（只存小时桶与直方图，不存原始样本）；诊断包按需生成，平时不占资源。
- 堆快照对比是流式解析，峰值只保留一份节点数组；同一时间只允许一份对比，文件上限 1.5 GiB、节点上限 4000 万、超时 120 秒。
- 健康评分与建议清单都是纯内存计算，随状态轮询一起算，不额外采集、不落盘。
- 渲染进程堆上报 30 秒最多一次、每次只有三个数字；崩溃转储只在点按钮时读，且只读文件头与几张表，单文件上限 512 MiB。

## 已知边界

- Host 完全卡死或 OOM 时插件无法继续工作。
- renderer 先死亡时页面通知不可用，依赖下次加载时展示本地事件、时间线与重启记录。
- 归因只能打开当前用户有权限的进程（本机约 320 个中 197 个可读），DSH 占比是下界估计。
- 续接无法知道中断前那个 turn 已经做完多少，因此注入文本强制要求先核对状态；这降低风险但不是零风险。
- 活动检测降低误重启概率，但不消除所有并发时序竞争。
- 插件内存采样只看窗口内分配、且结束时仍存活的对象，不代表插件总驻留；native 字节没有归属。清单只扫当前 profile 的 `node_modules`，别的 profile 或全局目录里的插件不在表里。
- 渲染进程里的 client 插件在另一个进程，host 侧够不着，不在插件内存视图范围。
- 黑匣子粒度 4 秒、只留约 48 秒；运行时信号的句柄与事件循环数据只在本进程存活期间有效，重启后从零开始。
- OOM 三分类是启发式判断，不是 minidump 级证据；黑匣子 4 秒粒度、12 个点，尾部最多覆盖约 48 秒，2 分钟的对齐窗口是留给日志落盘延迟的。
- 长期趋势的 p50/p95 来自 2% 宽的直方图，够画趋势线但不是精确值；精确值仍在实时压力快照里。
- 堆快照对比只读 `snapshot` 段与 `nodes`，**不含 edges 与 retainer**，所以它回答的是「哪类对象变多/变少」，不是「谁在引用它」。hidden 与 synthetic 节点、`(` 开头的内部名不计入。
- 「插件首次注册时刻」是首次可见注册时刻，不是精确加载耗时。
- 健康评分是加权和，不是物理量：权重写死在 `lib/health.js` 的 `HEALTH_WEIGHTS` 里；它把六类风险折成一个便于扫一眼的刻度，具体判断仍要看下面的原始数值与扣分明细。
- 渲染进程堆只有总量、没有归因，且只在页面打开时才可能上报；它取自 `performance.memory`，Chromium 这个 API 本身是估算值，因此是趋势参考而不是精确账。
- 崩溃转储的解析只到模块与内存表层级：不给调用栈、不给寄存器上下文、不做符号化；DSH 当前未启用 Crashpad，本机上通常无数据。
- 真实重启、不同启动方式与长期稳定性需按发布检查清单单独验证。

## 卸载

卸载会清理定时器、取消待执行动作并停止采集进程；`$DSH_HOME/memory-watchdog/` 下的历史记录需手动删除。**交接已开始时不要卸载**，detached helper 可能仍会完成本次重启。

## 许可证

MIT。

---

## English listing summary

Windows commit-memory watchdog for DSH Desktop. Monitoring, commit attribution, pagefile advice, the crash timeline and in-page warnings are always on; **automatic restart and resume-after-crash are both off by default**. Thresholds (warning/critical percentages, available commit, confirmation samples, cooldown, restart gate) are configurable and apply immediately. Attribution shows how much of the commit charge the DSH process tree holds plus the top consumers, and the restart gate (20% by default) blocks a restart when DSH is not the main committer or attribution data is missing — fail closed. Read-only pagefile advice never changes system settings. The 7-day timeline merges DSH `crash-*.log` entries with Windows virtual-memory events. When restart is enabled by the user, it restarts the entire DSH Desktop only after critical commit pressure is confirmed by consecutive samples, the gate passes and the desktop is confirmed idle; restarting can discard unsent drafts and bypasses the Electron shell's native quit confirmation, while profile/session data is still flushed by the Host's graceful shutdown. When resume is enabled, only turns marked interrupted (never ones you canceled) get one injected "verify the state, then continue" message, rate-limited and idempotent, and a resumed turn keeps that session's tools and permissions. No network access or telemetry. A per-plugin memory view lists every plugin installed in the current profile (`package.json` with a `dsh` field) and ranks V8 heap allocations inside the Host by `node_modules/<package>`, with a zero-cost radar counting each plugin's timers and listeners, periodic sampling on by default, per-hour growth verdicts (high/medium), reload A/B evidence (what a plugin keeps across a disable/enable round trip), on-demand export of a `.heapprofile` and a heap snapshot. A 4-second black box keeps the last ~48 seconds of pressure so the next start can show the trajectory right before a crash, and runtime signals track warning storms, active handle counts and event-loop delay p99 without ever intercepting them. Crashes that land within two minutes of the black box tail get the last twelve points attached inline and a heuristic OOM class (heap / external / system) rather than a generic "DSH crashed"; heap usage at or above 90% for three samples and external-plus-arrayBuffers growth at or above 200 MB/h each raise a one-shot notice without ever degrading or restarting anything. A 14-day trend keeps per-hour buckets (counts, peak, a 2%-wide histogram for p50/p95) in `trend.json` and never writes raw samples to disk, and a one-click diagnostics bundle exports status, the last 50 events, the trend, the plugin ledger, the black box and the capability probe as a single JSON attachment — home directories reduced to `~`, session ids truncated, and heap files deliberately excluded. `POST /api/memory-watchdog.snapshot-diff` compares the two most recent heap snapshots by constructor name and lists the ten biggest movers with byte and node deltas; it reads only the `snapshot` and `nodes` sections, so it answers which kinds of objects grew, not who retains them. A 0–100 health score weights commit pressure (30), commit growth (20), crashes (15), plugin memory (15), event-loop p99 (10) and renderer heap (10) into a single grade, always showing each component's weight, the points it lost and its raw reading — and a component without data costs nothing instead of being scored as perfect or as failing. A short-term ETA projects the minutes to the critical line from a 10-minute least-squares fit and shows it on the status pill, the summary popover, the card and the warning toast (only sustained climbs, nothing farther than a day). A growth watch covers both single processes and a whole program's processes summed together — 32 Chrome processes each adding a few hundred megabytes still surface as one program-wide notice, and the per-process notice for that program stays quiet for 30 minutes. The advice list merges thirteen sources (pagefile advice, pressure, the restart gate, high-risk plugins, heap near the limit, external growth, crashes, event-loop latency, process warnings, program-wide growth, resident growth, unattributed commit and the renderer heap) into one ordered table where every item carries a why and a how and is marked read-only advice or an action you can take. Unattributed commit sums the private commit of every readable process and subtracts it from commit, reporting the kernel paged/nonpaged pool and system cache alongside so "high commit, no guilty process" gets an explanation instead of a shrug. The renderer heap is reported by the client from `performance.memory` via `POST /api/memory-watchdog.renderer` (throttled to once per 30 seconds, stale after 120 seconds while keeping the last number, and explicitly a total rather than per-plugin attribution), and Crashpad dumps are parsed automatically when the crash count rises (throttled to once per five minutes) or on demand via `POST /api/memory-watchdog.minidump` — header, module list, memory info list and exception stream only, never the full memory streams, never writing or deleting a file, with a 512 MiB per-file cap. When a dump or a Windows crash record exists, `GET /api/memory-watchdog.report` downloads a Markdown incident report combining pressure, unattributed commit, dumps, crash records, incident snapshots, attribution and recommendations; with no crash data it refuses with a reason instead of offering an empty button. The Session panel carries one live commit-memory row (running while warning, attention while critical, with an expandable program-level attribution and the first advice item), Settings -> General shows a summary row with both switch states, and the /memory human command prints a compact report without reaching the model. The card header also links to the GitHub repository. Windows x64, DSH `>=0.2.0-rc.1 <0.4`. MIT.
