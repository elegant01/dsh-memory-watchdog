# DSH Memory Guard (dsh-memory-watchdog)

A Windows commit-memory watchdog for DSH Desktop. It continuously samples system commit charge, tells you **who is eating commit memory**, gives read-only pagefile advice and a 7-day crash timeline, and warns in the UI when memory enters the warning or critical range. **Automatic restart is off by default**, and **resume-after-crash is off by default**. It can also attribute V8 heap allocations inside the Host process **per plugin**, ranking each plugin's memory use and its leak risk.

- Platform: Windows x64
- DSH: `>=0.2.0-rc.1 <0.4`
- Automatic restart: **off by default (opt-in)**
- Resume after crash: **off by default (opt-in)**
- Plugin memory: **on by default** (zero-cost radar plus periodic heap-allocation sampling)
- Sampling: a lightweight PowerShell process owned by the plugin, using read-only performance counters
- No WMI/CIM, no service, no scheduled task, no native addon

## Automatic restart is off by default

Monitoring, attribution, the crash timeline and warnings start as soon as the plugin loads, but **nothing is restarted and no message is ever injected** until you enable the switches under
Settings → Plugins → DSH Memory Guard. The setting page always shows the full cost of enabling them; there is no confirmation dialog to expand or dismiss.

Turning the switch off immediately cancels any pending restart that has not started. Monitoring and warnings continue.

## Session panel and the /memory command

Since DSH 0.3.0 the plugin keeps one live row in the Session panel ("Memory 74.4% · 15.2 GiB available"): a warning turns it into running work on the Session island, and critical pressure asks for attention; expanding the row shows the program-level commit attribution and the first advice item. Settings → General gets one summary row that also shows the current auto-restart and crash-resume switch states.

Typing `/memory` in the composer (it never reaches the model) returns a compact report: commit usage, available amount, ETA to the critical line, the top three programs and the first advice item.

## Thresholds are configurable (defaults stay documented)

| Setting | Default | Range | Meaning |
| --- | --- | --- | --- |
| `warningPct` | 80 | 50–95 | commit percentage that raises a warning |
| `criticalPct` | 90 | 55–99 | commit percentage that raises critical; always above `warningPct` |
| `criticalAvailMb` | 2048 | 256–32768 | critical also fires when available commit falls below this |
| `confirmSamples` | 3 | 1–10 | consecutive samples required for any state change |
| `cooldownMinutes` | 30 | 5–1440 | minimum gap between restart attempts |
| `restartGatePct` | 20 | 0–100 | restart gate; 0 disables the check |
| `residentGrowMb` | 512 | 128–8192 | one process, or one program as a whole, growing this much (MiB) within 5 minutes raises one notice |
| `groupWatch` | true | switch | program-wide growth watch (programs with at least two processes) |
| `pluginMemory` | true | switch | plugin memory radar and the per-plugin view |
| `pluginSampling` | true | switch | run heap-allocation sampling periodically |
| `pluginSampleMinutes` | 15 | 5–120 | interval between periodic samples (minutes) |
| `pluginSampleSeconds` | 20 | 5–120 | length of each sampling window (seconds) |
| `pluginLeakMb` | 32 | 8–512 | per-hour growth that raises high (MiB); medium is 40% of it |

Every field is volatile, so a change applies immediately without restarting DSH. Out-of-range input is clamped to the boundary, and `criticalPct` is always kept above `warningPct`. There is also an absolute backstop: at 95% the state is critical regardless of available commit.

## What it does

- Reads Windows committed memory, commit limit, physical total and physical available every 5 seconds.
- Requires consecutive samples (three by default) to change pressure state and uses hysteresis to avoid flapping:

  | State | Enter (3 consecutive samples by default) | Exit |
  | --- | --- | --- |
  | normal | from unknown: three consecutive valid samples `<75%` | — |
  | warning | `>=80%` **or** available commit `<=6 GiB` | `<75%` back to normal |
  | critical | `>=90%` and available `<=2 GiB`, **or** `>=95%` | `<85%` back to warning |
  | unknown | missing, invalid or stale (>60 s) samples | three consecutive valid samples leave it by band: `<75%` to normal, a hot band to warning / critical |

- Samples **commit attribution** every 30 seconds: how much of the commit charge the DSH process tree holds, plus a per-program breakdown (expandable to individual pids).
- Projects an **ETA to the critical line** at the current rate on the status pill, the summary popover, the card and the warning toast; only a sustained climb is projected, and spikes or projections beyond a day are left out.
- **Growth watch** looks at both one process and the whole program: Chrome ×32, where each process adds a few hundred megabytes but the program doubles, is named as one program.
- Freezes an **incident snapshot** on every warning/critical transition: the commit figures, DSH share and the largest programs as they looked at that moment, so a spike can still be explained later.
- Splits the part of **commit that belongs to no process** into one read-only table: process totals, kernel paged/nonpaged pool and system cache, with a four-way verdict; shared pages and unreadable processes stay documented as boundaries.
- When the crash timeline sees the crash count rise, parses Crashpad **automatically** once (five-minute throttle); with a dump or a crash record, a **Markdown incident report** can be downloaded (pressure, unattributed commit, dumps, crash records, incidents, attribution and advice in one file).
- About 20 seconds after start, checks once for **DSH processes left over from a previous run** (under the install root, outside the current tree, parent chain dead). Detection is read-only; each leftover can be ended by hand.
- While commit pressure is critical, **automatic plugin heap sampling is paused** and manual sampling/snapshots are refused, so the watchdog does not add pressure; one catch-up sample runs about a minute after recovery.
- Reads the **pagefile and commit-limit configuration** every 5 minutes and gives read-only advice.
- Builds a **7-day crash and memory-event timeline** every 10 minutes from DSH crash logs and the Windows System event log.
- Counts every plugin's registered timers and listeners continuously (no sampling cost); with periodic sampling on, grabs a 20-second heap-allocation window every 15 minutes, ranks plugins by `node_modules/<package>`, and reports per-hour growth plus a leak-risk level. The card can sample on demand, export a `.heapprofile`, or write a heap snapshot.
- Keeps the last 50 events, viewable in the card and exportable as JSON, plus a "Copy diagnostics" button.
- Shows pressure state, action state, commit numbers, available commit, physical memory, Host RSS, cooldown, last error and the last restart record.
- Emits an in-page toast for warning / critical / recovery / collector errors / restart outcomes / setting changes, plus a small always-visible status pill in the bottom-right corner. **Clicking the pill opens a summary popover in place** (pressure percentage with used/limit, the current state and next action, the automatic-restart capability, activity detection, the latest event and error, the DSH share, the restart-gate verdict, the three largest consumers, and plugin memory — a totals line plus the top five plugins). Click the pill again, press Escape or click outside to collapse it; the popover reads the same status as the settings card, and its Refresh button re-fetches immediately.
- Sampler hiccups stay quiet: when a state enters unknown because samples went stale, the toast is **delayed by 2 minutes**; if samples come back within that window the transitions stay in the event log plus a "sample delays" counter (visible in the summary popover and the diagnostics text, with the worst lag) and no toast appears. A genuinely dead sampler still warns immediately.
- Cooldown survives a plugin reload; records are stored locally.

## Health score and the advice list

- The top of the card shows a 0–100 score and a grade: good ≥90, fair ≥75, poor ≥50, bad below that. Six weighted components add up to it: commit pressure 30, commit growth 20, crashes 15, plugin memory 15, event-loop p99 latency 10 and renderer heap 10.
- **Every point is traceable**: below the score the card lists the main deductions, then all six components with their weight, the points lost and the raw reading. A score without its numbers would be superstition.
- **Missing data never costs points.** If a probe has not run, the sample is stale, the plugin radar is off or the renderer never reported, that component shows "no data" and costs zero — it is neither treated as perfect nor as failing. The growth component needs at least two usable hour buckets spanning 30 minutes before it concludes anything.
- **The advice list** merges thirteen sources — pagefile advice, pressure state, restart-gate verdict, high-risk plugins, heap near the limit, external memory growth, crash count, event-loop latency, process warnings, program-wide growth, resident growth, unattributed commit and renderer heap — into one ordered table. Each item carries a "why" and a "how", and is marked as either **read-only advice** or an **action you can take** (for example "turning automatic restart on is enough"). It is capped at eight items and says how many were folded away.
- Pagefile advice used to render in the virtual-memory section; it now appears only here, so the same sentence never shows up twice.

## Commit attribution and the restart gate

- Attribution uses one `CreateToolhelp32Snapshot` process walk plus per-process `GetProcessMemoryInfo` (`PrivateUsage`), with the system commit total as the denominator. It is read-only, never reads another process's memory, and does not use WMI/CIM. One round takes about 1.9 s on the test machine, including PowerShell startup.
- The card shows the DSH process count, the tree's total commit, its share of the system commit charge, and the **top five programs** by commit (`name ×process count`, total bytes, share of the system commit). One Electron app often owns a dozen processes, so a per-pid list alone hides who is actually driving the commit charge.
- Each row expands into that program's individual processes with their commit, uptime and executable path; the expansion lists the eight largest, while the `×N` count is always the real total.
- Grouping reuses the process names from the same snapshot, so it opens no extra handles and adds no measurable probe time. The trade-off is that **one name is one group**: old and new versions of the same executable (for example a leftover instance after an upgrade) share a row, and the expansion separates them by pid and path.
- **Restart gate**: by default an automatic restart is only allowed when the DSH process tree holds at least 20% of the commit charge. If the share is lower, or attribution data is missing or older than 60 seconds, the restart is **blocked** (fail closed) and the reason is shown in the card and a toast — once per critical episode, not in a loop. Set `restartGatePct` to 0 to turn the check off.

## ETA to the critical line

- Every sample adds its commit usage to a **10-minute rolling window**, fitted with a least-squares slope; at least six points spanning two minutes are required before any projection.
- Only a sustained climb is projected: a passing spike produces nothing, a rate below 32 MiB/hour produces nothing, and a projection farther than 24 hours is withheld instead of printing "about 3 days".
- The target is the **earlier** of the two critical clauses: the percentage where `criticalPct` and `criticalAvailMb` both hold, or the 95% absolute line.
- It appears on the bottom-right status pill (only when the projection is within two hours, so the always-on pill does not grow), in the summary popover, as a card metric, and in the warning/critical toast — also only within two hours so it does not bury the notice itself.
- Pure calculation: the samples are the existing 5-second commit readings, so no probe was added. It is a linear projection; when usage plateaus the ETA simply stops showing instead of climbing forever.

## Growth watch (per process and per program)

- Each attribution round (30 seconds) checks two levels:
  - **Per process**: a top-10 process holding at least 1 GiB that grows by `residentGrowMb` (512 MiB by default) within five minutes is named once.
  - **Per program**: all processes of one program are summed first, with the same window and threshold; only programs with at least two processes take part, so the same climb is never announced twice.
- When both levels agree in the same round only the program-wide notice is sent; per-process notices for that program stay quiet for 30 minutes (the baseline still moves, so the same growth is not replayed).
- Both are warnings only. The program-wide watch can be turned off with `groupWatch` (on by default); it shares `residentGrowMb` with the per-process watch.
- Typical case: 32 Chrome processes each add a few hundred megabytes while the total doubles — the pid ranking cannot see it, the per-program sum can.

## Incident snapshots (attribution at the warning/critical transition)

- When pressure crosses into warning or critical, the attribution visible **at that moment** (DSH share, total bytes, top five programs) is written together with the commit figures to `$DSH_HOME/memory-watchdog/incidents.json`. The card lists the last five, ten are kept, and the diagnostics bundle includes them.
- The attribution probe runs every 30 seconds, so most transitions already have a fresh sample (≤2 minutes) and record it directly. Older samples are marked `stale`, refreshed once in the background and written back to the same entry with a “filled in at” time.
- A failed refresh does not invent a conclusion: the card says no sample was available at that moment. This is the ranking as seen then, not a precise post-hoc reconstruction.
- The `incidentSnapshot` switch is on by default; turning it off stops new records, it does not delete the file.

## Leftover processes (remnants of a previous run)

- Killing DSH and reopening it quickly can leave child processes behind. About 20 seconds after start, one scan lists processes whose executable is under the current install root, that are not part of the current tree, were created before this Host, and whose parent chain ends at a **dead pid**.
- A second, still-running DSH instance is never listed because its parent chain is alive; processes started after this Host are never listed either.
- Each row shows pid, name, commit, uptime and executable path, and can be ended individually. Detection is read-only; before ending anything the helper re-checks the pid, image name, **exact creation time**, install root and current tree membership, so a recycled pid or a process that joined the tree is skipped.
- A scan older than 10 minutes is stale: check again before ending anything. The `orphanScan` switch only controls the automatic startup scan (on by default); the manual check in the card always works.

## Pagefile advice (read-only)

- Reads `PagingFiles` / `ExistingPageFiles` from `Session Manager\Memory Management`, the actual pagefile sizes, and `GetPerformanceInfo` for the commit limit and physical memory.
- Warns when there is no pagefile, when the commit limit is less than 2 GiB above physical memory, when every pagefile sits on the system volume (on machines with ≥16 GiB RAM), and notes when Windows manages the pagefile automatically.
- The plugin **never changes any system setting** and never drives the Windows virtual-memory dialog for you. Changing the pagefile is your own action and usually needs a reboot.

## Crash timeline

- Collects `%APPDATA%\@deepseek-ai\dsh-desktop\logs\crash-*.log` (the first line of the `--- error ---` section) and System log events `2004` (virtual memory exhaustion), `26` (low virtual memory popup) and `41` (unexpected shutdown) over a 7-day window, up to 20 entries.
- Also reads Windows **Application** log events `1000`/`1001`/`1002` (application crash / hang) and extracts the faulting module, exception code and fault bucket: timeline entries get a `[module]` suffix and the header shows "{n} application faults". The module is reduced to its file name (e.g. `node.exe`) and the rest of the message is capped at 120 characters.
- Multiple logs from one incident (`main` + `renderer` + `web-boot`) are merged into a single entry, prioritized OOM > application fault > host > main > renderer > application hang > web-boot.
- Everything is read locally and nothing is uploaded. Log bodies can contain local paths, so the card only shows the first error line and the copied diagnostics contain **no** log bodies and no full session ids.
- **Pre-crash tail and OOM class**: when a previous-run black box ends within 2 minutes of a crash entry, that entry carries up to 12 tail points (`trail`) and the card expands "Black box before the crash" under it, showing usage, heap and external memory per point. The last point also classifies the crash: heap usage ≥95% is `oom-heap`; `external + arrayBuffers` ≥1 GiB and ≥50% of RSS is `oom-external`; commit usage ≥90% is `oom-system`; if none matches, no conclusion is drawn. The class is a heuristic, not evidence from a crash dump.

## Resume after a crash (off by default)

When `resumeAfterCrash` is on, the plugin scans sessions after DSH restarts and injects one "verify the current state, then continue" message into conversations whose turn was interrupted:

- Only `turn/end` with `reason.kind === 'interrupted'` is resumed; `aborted` (you stopped it yourself) is **never** resumed.
- Only sessions with a human prompt in the last 12 hours that are not running and not blank qualify, and the interruption must be at least 20 seconds old so a freshly opened session is not raced.
- At most two attempts per session per hour; the counter resets once an hour without a new attempt.
- If a subagent was interrupted, the parent session is woken once even when its own turn already ended `completed`, and that child is then marked handled so a zombie child cannot wake the parent forever.
- The injected `requestId` is derived as `memory-watchdog-resume-<sessionId>-<turn>[-child]`, so repeated scans cannot inject twice.
- Scans run at 20 s / 60 s / 180 s / 600 s after startup, and deferred sessions are rescheduled at their due time. The card also has a "Scan now" button.
- The ledger lives in `$DSH_HOME/memory-watchdog/resume.json`; the card shows the shortened session id, turn, cause and attempt count.
- A resumed turn runs with that session's existing tools and permissions — **the main thing to weigh before turning this on**.

## Plugin memory (per-plugin attribution and leak verdicts)

Every host plugin runs inside the same V8 isolate, and Node does not account heap per module, so this view cannot show a true "RSS per plugin". Instead it gives two signals you can reason about: **allocation attribution** and **occupancy trend**. The table is seeded from the **plugin inventory of the current profile**: at startup it scans `node_modules` for any package whose `package.json` carries a `dsh` field (scoped packages included), so every installed plugin gets a row with its resolved version even before any window exists; sampling then fills in bytes, share and growth. Plugins installed into another profile or a global directory are not in the inventory.

- **Radar (on by default, no sampling cost)**: wraps `setInterval`/`clearInterval` and the `EventEmitter` methods `on`/`once`/`addListener`/`removeListener`/`off`/`removeAllListeners`, and uses the registration stack to credit each timer and listener to the package of its **direct caller**. Ownership is decided by longest-prefix match against the installed plugin directories; frames owned by this plugin, `node:` builtins and framework/local-script frames are skipped instead of being blamed on the caller. If nothing could be attributed at all the card warns and shows "attributed N / dropped M". Uninstall restores the globals completely. (Early builds attributed to the first app frame, which charged a few leaked listeners for every log line; fixed.) Uninstall restores the globals completely.
- **Periodic sampling (on by default)**: every `pluginSampleMinutes` minutes it runs `HeapProfiler.startSampling` (`samplingInterval` 32768, V8's own default) for `pluginSampleSeconds` seconds and keeps only allocations that are **still alive when the window ends**, attributing them by the nearest JS frame URL to `node_modules/<package>` (including `@scope/pkg`, `app.asar/dsh/<pkg>`, `.dsh-src/<pkg>`). Native bytes with no JS frame are reported in their own column and are not split across plugins. A baseline window runs about 45 seconds after startup, and up to 48 windows are kept (15-minute cadence by default, so roughly twelve hours of trend). Automatic windows are skipped while the live heap exceeds 768 MiB or the commit headroom is under 8 GiB (counted in `sampling.budgetDefers`) and resume on their own.
- **Risk levels**: with less than 10 minutes of span the verdict is unknown and nothing is concluded; beyond that a least-squares per-hour growth is compared against `pluginLeakMb` (high) and 40% of it (medium), and a timer+listener total growth of 5 also raises medium. High/medium entries list their reasons (`bytes-growth`, `handle-growth`, `short-span`, `not-enough-data`), and a high entry suggests reloading just that plugin.
- **Allocation-site drill-down**: entries at high/medium level list their top three hot allocation sites as `lib/xxx.js:123 · grow · 4.2 MiB`, so you get the file and line instead of just "this package is growing". Sites are accumulated per unique sample-stack `url:line`; `node:` builtin frames have no file or line and render as `—`.
- **Forced collection before sampling**: every window calls `HeapProfiler.collectGarbage` right before `stopSampling`, so short-lived garbage from the window is dropped before aggregation and growth only counts what actually survived. The card shows the last reclaim size and duration (e.g. "Forced collection before sampling reclaimed 6.3 MiB (55 ms)").
- **Sampling self-monitoring**: each window records its actual duration, the `process.cpuUsage()` delta and system commit before/after. When CPU usage exceeds 60% or commit grows by ≥256 MiB, the card says "this sample may have influenced the result"; otherwise it shows a line such as "Last sample cost: 20 s · CPU 12% · commit +0.0 MiB". This is informational only and never downgrades a verdict.
- **First seen**: the first time the radar sees a package register a timer or listener it stamps a timestamp; combined with the host boot instant derived from `process.uptime()` that yields "how long after boot this package first registered", shown under the plugin row with earliest first. **This is the first visible registration, not an exact load cost** — a plugin that registers its first timer long after boot shows that long gap, not the time its module took to `require`.
- **Four buttons**: "Sample now" grabs one window immediately; "Export heap sample" saves the last full profile as `.heapprofile` (openable in Chrome DevTools' Memory panel); "Heap snapshot" calls `v8.writeHeapSnapshot` for a `.heapsnapshot` (synchronous; measured cost is about 12x the live heap) and is **refused outright when the heap exceeds 768 MiB or the predicted cost exceeds the available commit** (HTTP 409 `snapshot-too-large`, the button greys out and states why); "Compare the last two snapshots" reads the `snapshot` section of the latest two files (no edges), aggregates `self_size` by constructor name and lists the ten largest changes, e.g. `Map · 4.0 MiB → 6.0 MiB (+2.0 MiB) · 12 → 18 objects`. Parsing is chunked and streaming, only one comparison runs at a time, and with fewer than two snapshots the card asks you to take them first. Only the latest two snapshots are kept. The "Download diagnostics" button is described under "Diagnostics bundle" below.
- **Applies immediately**: all five switches are volatile settings and need no DSH restart; turning `pluginMemory` off fully restores the radar and stops sampling.
- **Reload A/B (0.5.0)**: when the radar sees a plugin's timers and listeners drop to zero (disabled in the plugin manager, or a dev hot reload) it records the moment and compares bytes once the plugin comes back, showing "Reloads observed: N" plus lines like `kept +8.0 MiB (40.0 MiB → 48.0 MiB)`. Coming back to the previous size means that reload was clean; coming back fatter means the plugin leaks across its reload path — the most direct evidence for "reload this plugin or restart DSH".

## Pressure backoff (the watchdog does not add pressure)

- A heap sampling window costs CPU and can raise commit charge (self-monitoring flags a growth above 256 MiB as `intrusive`). While commit pressure is **critical**, automatic sampling windows pause, and manual “sample once”, “export heap profile”, “heap snapshot” and “diff snapshots” return `pressure-critical` (HTTP 409); the card disables those buttons and says why. Full heap snapshots are additionally gated by the heap cap and commit headroom described above; a refusal is recorded as a `snapshot-blocked` event.
- About a minute after pressure leaves critical, one catch-up sample runs; missed windows are not replayed. Pause count and the pause start are shown in the plugin section.
- Only heap work that adds commit charge is paused: pressure sampling, attribution, the crash timeline, the diagnostics bundle and minidump header parsing keep running. The `pressureBackoff` switch is on by default.

## Heap near-limit and external growth

- Every pressure sample now also records `heapUsed` / `heapTotal` / `external` / `arrayBuffers`, both in the black box and in the `heap` part of the status.
- Three consecutive samples at ≥90% heap usage raise one "heap near limit" toast; it only resets below 85%, so one high-pressure episode does not toast every 5 seconds.
- External memory (`external + arrayBuffers`) is sampled as one marker per 60 seconds; a rate is only reported once the span reaches 30 minutes (a single jump is not growth). A rate ≥200 MB/h raises one "native allocation growth" toast and it resets below 100 MB/h.
- Both are informational only: they never downgrade pressure, arm a restart or change a leak verdict. The thresholds are constants (`HEAP_NEAR_LIMIT_PCT` / `HEAP_EXTERNAL_GROWTH_MB`) and do not follow `criticalPct`.

## Long-term trend (14 days)

- Every sample goes into an **local-time** hourly bucket in addition to the black box: count, sum, max, a fixed 2%-wide histogram, and action / warning counters. The histogram is what makes p50 and p95 answerable while keeping **no raw samples on disk** — which is why it can afford to retain 14 days.
- `$DSH_HOME/memory-watchdog/trend.json` is rolled out every 10 minutes (a one-second tick obviously cannot rewrite the whole file on every sample), atomically via tmp + rename. A crash costs at most the last ten minutes, not the file.
- The card's "Long-term trend" section shows the last 7 days, one row per day, drawing each day's peak usage and action count with `ShareRow` (≥80% amber, ≥90% red) and no third-party chart library. The line above it summarises "Last 14 days · N samples · peak X%".
- Expired buckets are pruned against "midnight today minus 13 days", so the retention window rolls over instead of counting from startup.
- A bucket whose histogram went missing (hand-edited file, written by an older version) is dropped as invalid rather than read as 0 — otherwise the trend line would be silently flattened and look like "that day was idle".
- Buckets follow the local clock: a machine at UTC+05:30 must still get one bucket per local hour, never a UTC cut.

## Renderer heap (a total, not an attribution)

- The renderer that draws the UI and the Host process are two separate heaps. The Host can read its own and cannot reach the renderer's, so the client reads `performance.memory` (Chromium only) and posts `usedJSHeapSize` / `totalJSHeapSize` / `jsHeapSizeLimit` to `POST /api/memory-watchdog.renderer`; the host keeps only the latest reading and the card shows used against the limit.
- **This is a total, not per-plugin attribution.** Which plugin inside the renderer holds how much is invisible to this plugin, and deliberately out of scope; per-plugin attribution lives on the Host side, see "Plugin memory".
- Reports are throttled to one per 30 seconds and the card sends one on mount. If no new reading arrives for 120 seconds the figure is marked stale — **the last number is kept but marked unavailable**, it is never shown as 0 and never presented as current.
- A single reading above 64 GiB is rejected as nonsense. A browser without `performance.memory` is recorded as "unsupported", which is a lasting state: it does not turn into "stale" over time.

## Unattributed commit (what no process owns)

- While enumerating processes the attribution probe also sums `PrivateUsage` over **every process whose handle it could open**; commit minus that sum is the part "no process owns". The same `GetPerformanceInfo` call reads **kernel paged pool, nonpaged pool and system cache**, and the card's "Unattributed commit (read-only)" section shows the three figures plus one verdict.
- Four verdicts: a remainder under max(5% of commit, 512 MiB) means processes explain it; otherwise kernel pools covering at least half mean a driver is the likely source; a system cache of at least 2 GiB covering half means file caching is plausible; anything else stays "other" — drivers, shared pagefile sections, or processes that could not be opened.
- Boundaries: process totals **only include processes whose handles could be opened** (the card states readable / total). Shared pagefile sections belong to no single process and unreadable processes never enter the sum, so both land in the remainder; it is an explanation, not a verdict against one process. When pressure is warning/critical and the remainder is at least 1 GiB, the advice list gains one entry pointing at this section.
- The numbers come from the existing `top.ps1` and `system-info.ps1`; no new probe and no extra handles.

## Crash dumps (Crashpad, parsed automatically after a crash)

- The card has a **Parse recent dumps** button that calls `POST /api/memory-watchdog.minidump` and scans `%LOCALAPPDATA%\@deepseek-ai\dsh-desktop\Crashpad\reports\*.dmp` (the same layout under `%APPDATA%` is also tried).
- **Automatic parse**: whenever the crash timeline sees the crash count rise (including the first history read after startup), it scans Crashpad once in the background. Repeated scans are throttled to one per five minutes, and the manual button always works.
- Only the **header, module list, memory info list and exception stream** are parsed: it reports the crash code (for example `STATUS_NO_MEMORY` or `STATUS_STACK_BUFFER_OVERRUN`), the thread, the five largest modules, and the memory-range count with committed/reserved totals. It **never reads the full memory streams**, and never writes, changes or deletes a file.
- Limits: a single `.dmp` above 512 MiB is skipped (by stat size, without reading it), at most five files are opened per scan, only one scan runs at a time, and one bad file does not fail the rest.
- On the test machine DSH currently does **not** enable Crashpad — the directory does not exist — so this button normally reports "directory not found" and the automatic scan records the same answer. That is not a failure; it means DSH never turned dumps on. If dumps do appear, it parses them as described.

## Incident report (Markdown)

- When a dump or a Windows crash record exists, the card offers **Download incident report (Markdown)** through `GET /api/memory-watchdog.report`. The report combines the pressure snapshot (including the ETA), unattributed commit, Crashpad dumps, Windows crash records, incident snapshots, current attribution and recommendations into one human-readable Markdown file named like `dsh-memory-watchdog-incident-2026-12-07T12-00-00.md`.
- With neither dumps nor crash records it **does not produce an empty report**: the route returns 409 with a reason and the card says "no dumps or crash records yet; enable Crashpad and reproduce the crash", instead of showing a button that does nothing.
- The diagnostics bundle (JSON) also carries `incidentReport.lines` (stored as lines so the 4000-character redaction cap cannot truncate it), passed through `redactValue` like everything else. The report is composed from already collected status only: no new probe, no file writes.

## Ending a process (manual)

- Every row under "Largest commit consumers by program" has an **End** button; after confirmation it ends all processes of that **program** from a fresh attribution sample via `POST /api/memory-watchdog.kill` with `{"name":"chrome.exe"}`. Expanding a row also allows ending a single PID (`{"pid":1234}`).
- Only program names from the **latest attribution sample** are accepted, and the host samples again on click (member cap 256) instead of trusting the list on screen; a stale sample, a vanished program or an incomplete member list is refused.
- A group that contains any DSH process is refused as a whole (for example when DSH itself runs inside `node.exe`), as are critical Windows processes (explorer, svchost, lsass, dwm, …).
- Before each pid is stopped the helper re-checks pid and image name, so a recycled pid is skipped rather than hit.
- The outcome (ended / skipped / refused) is recorded as a notice in the card.

## Diagnostics bundle (one click)

- The **Download diagnostics** button saves a single JSON attachment named `dsh-memory-watchdog-diagnostics-2026-10-30T15-04-11-000Z.json`. It holds a status summary, the last 50 events, `trend.json`, `plugin-memory.json`, `blackbox.json`, `capability.json`, the incident snapshots and `incidentReport.lines` (the same Markdown report, line by line).
- It **excludes** heap profiles (`.heapprofile`), heap snapshots (`.heapsnapshot`) and all log text. A heap file is raw heap content; no amount of path scrubbing makes that safe to send. A `bundle.excluded` field states this inside the file so nobody has to guess why something is missing.
- The whole payload passes through `lib/redact.js` before it is serialised: `C:\Users\<name>`, `/Users/<name>` and `/home/<name>` become `~`, and session ids keep only their first eight characters. This is the **only** channel that can carry machine detail off the computer, so the rules have dedicated tests (`test/redact.test.js`) and preflight fails if `lib/bundle.js` stops calling `redactValue`.
- A missing file is not a failure: an unwritten `trend.json` shows up as `{ ok: false, error: "not written yet" }` and everything else still arrives.
- Served by `GET /api/memory-watchdog.bundle` with `content-disposition: attachment`, so the browser saves it instead of rendering it. No compression dependency is pulled in; it is one readable JSON file.

## Black box (last 60 seconds of the previous run)

- Every 4 seconds one line of usage, RSS, heap used and pressure state is appended to `$DSH_HOME/memory-watchdog/blackbox.json`, keeping only the last 12 points (about 48 seconds).
- On the next start, a file written by a different pid is treated as the tail of the previous run and shown in the "Crashes and memory events" section as "Last 60 seconds before the previous exit", one line per point such as `17:20:41 · 91.2% · RSS 1.8 GiB · heap 420 MiB · critical`. Usage ≥90% is red, ≥80% amber.
- A file written by the same pid (this plugin being hot reloaded) is ignored and never counted as a crash.
- When a crash entry falls within ±2 minutes of the tail's end time, it carries that tail and its OOM class directly (see "Crash timeline").
- Writes are atomic (tmp + rename) and throttled to one per 4 seconds, so the cost is negligible and only one small file is kept on disk.

## Runtime signals

- **Process warnings**: counted per `warning.name` so a storm like `MaxListenersExceededWarning` shows its total and the top three names. Counted, never intercepted.
- **Active handles**: `process.getActiveResourcesInfo()` every 5 seconds, showing the total, the change over the last minute (signed) and the top types (`Timeout`, `TCPSocketWrap`, …).
- **Event loop delay**: `monitorEventLoopDelay` (20 ms resolution) read and reset every 5 seconds, showing p99 / mean / max — when DSH stutters you can tell whether it is memory pressure or a blocked loop.
- Uncaught exceptions are only counted through `uncaughtExceptionMonitor`; `unhandledRejection` is **deliberately not** listened to, because attaching that listener changes Node's fatal default and would turn "should have crashed" into "did not crash".

## How a restart is decided

Automatic restart begins only when **all** of the following are true:

1. the user has enabled the switch;
2. pressure is confirmed critical with a fresh sample, including a re-check immediately before handoff;
3. no cooldown (30 minutes by default) is active and this critical episode has not already been attempted;
4. the restart gate passes (DSH's commit share is high enough, or the gate is set to 0);
5. activity checks explicitly confirm idle;
6. the platform and DSH version are supported;
7. the helper capability self-check has passed;
8. the user has not canceled the pending action.

Activity checks cover running agents, queued `nextTurn` / `nextStep` work, and `running` / `stopping` jobs in both the global and per-agent scopes. If the activity API is missing, throws, or returns an unreadable shape, the plugin treats the desktop as **not idle**.

Idle must be confirmed by three checks one second apart, followed by a 1.5-second grace period. New work during the grace period cancels the confirmation and returns to waiting. Busy desktops are never force-restarted; while waiting, a reminder is shown at most every five minutes.

The restart uses a two-phase handoff. The helper first verifies the Host and Electron main process executable, creation time and parent relationship, writes `verified`, and waits for the Host's `go`. Before writing `go`, the Host re-checks every condition, including the restart gate. If `go` never arrives (20-second timeout), the Host exits early, or the user cancels, the helper exits without touching any process.

## Read this before enabling it

- The switch restarts the **entire DSH Desktop** (the Electron main process and all of its children), not just the UI or the plugin.
- Restarting **can discard unsent drafts**.
- The handoff **bypasses the Electron shell's native quit confirmation**. Profile and session data are still flushed by the Host's graceful shutdown, but you will not be asked again in the UI.
- If commit pressure comes from other software, **restarting DSH may not help** — that is exactly what the restart gate is for.
- At most one restart per configured cooldown (30 minutes by default), and at most one attempt per persistent critical episode. Failures also enter cooldown and are not retried in a storm.
- Before relaunching, the helper waits for the old processes to exit (up to 10 seconds) and the port to be released (up to 10 seconds). If the old instance is still running or the port is still held, the attempt is recorded as failed and **no new instance is started**, avoiding a double instance or a silent failure.
- After the old instance exits, the helper waits up to 30 seconds for commit to fall. If that wait times out it still relaunches, which may trigger another episode soon. The new instance must listen on the original port within 15 seconds after a 3-second startup observation window; otherwise the attempt is recorded as failed (the new process is not killed automatically).
- A restart can take tens of seconds, during which DSH Desktop is unavailable.
- With resume enabled, the plugin **injects messages into your conversations on your behalf** and lets the agent keep working; a resumed turn has that session's existing tools and permissions.

The plugin does **not** guarantee protection from OOM, crashes or data loss, and does not promise an object-level leak root cause; the plugin-memory view only gives per-package allocation attribution and trend levels. It is not an independent system-level watchdog.

## Permissions and process behavior

- Sampling uses Windows PowerShell from its fixed system path in a hidden window. It uses a process-scoped `-ExecutionPolicy Bypass` only; it **never changes** machine or user execution policy persistently.
- All four PowerShell resources are read-only: `collector.ps1` (performance counters), `top.ps1` (per-process commit), `system-info.ps1` (pagefile and commit limit) and `crash-history.ps1` (crash logs plus `Get-WinEvent`). None of them uses WMI, CIM or `wmic`.
- Capability checks and pre-handoff checks read the target executable path, creation time and command line, and verify the Host/Electron parent relationship.
- During a restart, only the **identity-verified** Electron main process, the Host, and previously recorded descendants with the same executable are touched. The helper may suspend first and terminate only after a timeout. It does **not** use `taskkill /IM ... /T /F` and does not choose victims by memory usage.
- Resume only calls DSH's `sessionController` `list` / `inspect` / `prompt` (with `mode: 'queue'`). It uses no process-creation API and writes nothing outside the session log.
- Plugin-memory sampling reads allocation stacks in-process through `node:inspector`'s `HeapProfiler`; it never attaches to another process or opens a debug port, and exported profiles and snapshots are written only under `$DSH_HOME/memory-watchdog/`.
- State, events, capability results, the resume ledger and handoff files live under `$DSH_HOME/memory-watchdog/` (default `~/.dsh/memory-watchdog/`).
- Status, events, cancel and resume routes are registered through DSH's authenticated `ctx.connection.fetch`; responses are not cached. The client cannot supply a PID, executable, command line, script path or helper arguments, and cannot change settings.
- The plugin makes no network requests and uploads no telemetry or diagnostics.

## Resource cost

- The resident sampling PowerShell process uses about **62–70 MB** working set and **~49 MB** commit in local measurements; sampling runs every 5 seconds and takes about 7 ms per sample.
- One attribution round takes about **1.9 s** (every 30 s), pagefile info about **1.8 s** (every 5 minutes) and the crash timeline about **1.6 s** (every 10 minutes). All three are short-lived processes that exit when done.
- The leftover-process scan runs once about 20 seconds after start (manual checks in the card are separate) and is another short-lived PowerShell process; a helper only starts when a kill is actually requested.
- The helper starts only for an actual handoff and does not stay resident.
- The plugin-memory radar is plain JS counting and costs next to nothing; allocation sampling only records during the window and aggregates once at the end, so its cost scales with the allocation rate. Writing a `.heapsnapshot` pauses the Host for hundreds of milliseconds to seconds depending on heap size; the card warns first.
- The 14-day trend rewrites `trend.json` every 10 minutes (hourly buckets and histograms only, never raw samples); the diagnostics bundle is built on demand; the snapshot diff streams both files in 1 MiB chunks and keeps only one node array at a time (1.5 GiB per file, 40 million nodes, 120 s timeout), with one comparison allowed at a time.
- The health score and the advice list are pure in-memory computations derived from the status snapshot; they add no sampling and write nothing to disk.
- The renderer heap report is at most one post every 30 seconds carrying three numbers; minidumps are read only when the button is pressed, and only the header and a few tables are touched, with a 512 MiB per-file cap.

## Notification boundary

DSH does not currently expose a system notification or tray API to plugins. Notifications therefore exist only inside the page (toast plus the always-visible pill); **system-level notifications are not promised**. If the renderer is already dead or no page is open, in-page prompts are unavailable. Events, the crash timeline and the last-restart record under `$DSH_HOME/memory-watchdog/` are shown the next time the UI loads.

## Known limits

- If the Host itself is completely hung or OOM, the plugin cannot continue. This boundary cannot be removed.
- If the renderer dies before the Host, in-page notifications are unavailable.
- Attribution can only open processes the current user may query (about 197 of ~320 processes on the test machine), and the share is measured against total commit, so the DSH share is a lower bound.
- Resume cannot know how much of the interrupted turn already happened, which is why the injected message demands a state check first. That reduces the risk; it does not remove it.
- Activity checks reduce the chance of a bad restart but do not eliminate every concurrency race.
- Plugin-memory sampling only sees allocations made inside the window that are still alive when it ends: it is evidence of "who is growing during this period", not a plugin's total occupancy. Short-lived allocations that die before GC never appear, and native bytes have no owner. Allocation sites work the same way: `(native)` frames have no JS file or line, so they are attributed to the nearest JS caller, and a site rendered as `—` means that memory was not allocated by a JS line.
- Client plugins live in the renderer process, which the Host-side inspector cannot reach, so they are outside the plugin-memory view; that column only covers the Host process total.
- The black box keeps one point per 4 seconds and only the latest ~48 seconds, so it shows the trend right before a crash rather than being a full time series; when a process is killed, the final point may be up to 4 seconds old.
- Handle and event-loop signals are only valid while this process is alive and start from zero after a restart; warnings and uncaught exceptions are counted but never intercepted, so they cannot be used to "prevent" a crash.
- The OOM classes (heap / external / system) are heuristic conclusions drawn from the last black box point, not minidump-grade evidence: the black box keeps one point per 4 seconds and at most 12 points, so the tail covers roughly 48 seconds, and the ±2 minute alignment window is there to absorb log flush delay.
- Trend p50/p95 come from a fixed 2%-wide histogram: good enough for a trend line, not exact values; read the live pressure snapshot for those. Only buckets are persisted, never raw samples, so history outside the retained buckets cannot be reconstructed.
- The snapshot diff reads only the `snapshot` and `nodes` sections, never `edges` or retainers, so it answers which kinds of objects grew or shrank, not who retains them. `hidden` and `synthetic` type nodes and internal names starting with `(` are skipped, and nodes sharing a constructor name are merged.
- The health score is a weighted sum, not a physical quantity: the weights are fixed in `HEALTH_WEIGHTS` in `lib/health.js`, and changing them changes the score. It folds six kinds of risk into one glanceable scale; the judgement still rests on the raw readings and the deduction breakdown shown underneath. A component without data is marked "no data" rather than counted as perfect or as failing.
- The renderer heap is a total with no attribution, and it only exists while the page is open — a closed page means "no data". It comes from `performance.memory`, which Chromium documents as an estimate rather than an exact residency figure, so treat it as a trend reference, not a ledger.
- Crash dump parsing stops at the module and memory-table level: no call stack, no register context, no symbolisation. It says which module crashed and what memory looked like, not which line. DSH does not enable Crashpad today, so on the reference machine this feature usually has no data.
- Different Windows / DSH launch paths may change the job flags. When the helper self-check finds it runs inside a job, it measures whether a new process can escape that job by starting two no-op children that exit immediately: if the escape works, automatic restart stays available (the card shows which escape was used); if it does not, the check fails closed. No process is ever terminated by this probe. Switching to a taskbar / Explorer launch only helps when that job came from the terminal or agent that started DSH - on the reference machine DSH creates a job for its own process tree, so the launch path changes nothing.
- Incident snapshots record the attribution sample as it was **at the warning/critical transition**; a sample older than two minutes is marked `stale` and refreshed in the background, so the card never pretends to know who held the memory before the fill-in completes.
- Leftover detection depends on the parent chain ending at a dead pid: if an old instance was re-parented to a live process by an external tool, or its pid was reused by an unrelated program, it is not listed. This prefers a miss over a wrong kill. Ending is one pid at a time; there is no group action.
- Pressure backoff pauses heap sampling and snapshots only, not pressure sampling, attribution or the crash timeline, so during critical pressure the card still shows who holds the commit, just not fresh per-plugin allocation attribution.
- Real-world restarts, different launch paths and long-term stability still need to be verified against the release checklist.

## Install and uninstall

Install from DSH Market, or use DSH's plugin installation capability to install a built npm tarball. No service is required after installation, and no build step runs on the consumer machine.

On uninstall the plugin clears its timers, cancels pending actions and stops the sampling child process. Historical files under `$DSH_HOME/memory-watchdog/` are not deleted automatically and may be removed manually once no longer needed. **Do not uninstall while a restart handoff is already in progress**: the detached helper may still complete that restart.

## Development

```text
npm test          # node:test unit and integration tests
npm run preflight # package-content and safety-rule checks
npm pack          # build a tarball that needs no consumer build step
```

The source is ESM JavaScript, PowerShell and a browser client bundle. There is no TypeScript build, native addon or install script.

Releases are handled by `.github/workflows/release.yml`: pushing `main` or publishing a Release publishes to npmjs (OIDC, with provenance) and GitHub Packages, and attaches the `npm pack` tarball to the Release. See the "发布" section of [DEV.md](./DEV.md) for the release steps and the command that backfills a historical Release.

### Data files

| File | Purpose |
| --- | --- |
| `state.json` | Persistent cooldown and last-attempt information |
| `last-event.json` | Most recent pressure / action event |
| `events.json` | Last 50 events (used by the card and the JSON export) |
| `last-restart.json` | Most recent restart result (shown at startup) |
| `capability.json` | Most recent helper capability self-check |
| `resume.json` | Resume ledger (attempts, handled children, unreadable sessions) |
| `plugin-memory.json` | Plugin-memory ledger (window series, verdicts, reload A/B, sampling metadata) |
| `blackbox.json` | Black box: last 12 pressure samples of this run (shown as the previous run's tail after a restart) |
| `incidents.json` | Incident snapshots: attribution at warning/critical transitions (last 10) |
| `heap-<time>.heapprofile` | Allocation profile saved by "Export heap sample" |
| `heap-<time>.heapsnapshot` | V8 heap snapshot written by "Heap snapshot" (latest two kept) |
| `handoff/<id>/` | Two-phase handoff markers and result |

## License

MIT. See [LICENSE](./LICENSE).
