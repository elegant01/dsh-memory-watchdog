export const PLUGIN_NAME = 'dsh-memory-watchdog'
export const PLUGIN_VERSION = '0.14.3'

export const GIB = 1024 ** 3

export const SAMPLE_INTERVAL_MS = 5000
export const STALE_AFTER_MS = 60000
export const STALE_NOTICE_DELAY_MS = 120000
export const CONFIRM_SAMPLES = 3

export const WARNING_PCT = 80
export const CRITICAL_PCT = 90
export const CRITICAL_ABS_PCT = 95
export const CRITICAL_AVAIL_BYTES = 2 * GIB
export const WARNING_AVAIL_BYTES = 6 * GIB
export const CRITICAL_EXIT_PCT = 85
export const NORMAL_PCT = 75

export const COOLDOWN_MS = 30 * 60 * 1000
export const IDLE_CONFIRM_CHECKS = 3
export const IDLE_CHECK_INTERVAL_MS = 1000
export const IDLE_GRACE_MS = 1500
export const WAITING_REMINDER_MS = 5 * 60 * 1000
export const NOTICE_LIMIT = 50

export const HANDOFF_VERIFY_TIMEOUT_MS = 15000
export const HANDOFF_FROZEN_TIMEOUT_MS = 8000
export const GO_WAIT_TIMEOUT_MS = 20000
export const HOST_EXIT_WAIT_MS = 10000
export const TARGET_EXIT_WAIT_MS = 5000
export const PORT_RELEASE_WAIT_MS = 10000
export const MEMORY_RECOVERY_WAIT_MS = 30000
export const MEMORY_RECOVERY_PCT = 80
export const MEMORY_RECOVERY_AVAIL_BYTES = 4 * GIB

export const COLLECTOR_MAX_LINE_BYTES = 8192
export const COLLECTOR_MAX_BUFFER_BYTES = 65536
export const COLLECTOR_BACKOFF_MS = [1000, 2000, 4000, 8000, 16000, 30000]
export const COLLECTOR_MALFORMED_RESTART_AFTER = 5
export const POWERSHELL_TIMEOUT_MS = 20000

export const STORE_VERSION = 1
export const CANCELABLE_ACTIONS = new Set(['waiting', 'confirming'])
export const ACTION_STATES = ['observing', 'waiting', 'confirming', 'handoff', 'cooldown']
export const PRESSURE_STATES = ['normal', 'warning', 'critical', 'unknown']

export const HISTORY_LIMIT = 50
export const HISTORY_STATUS_ITEMS = 10

export const ATTRIBUTION_TOP_N = 10
export const ATTRIBUTION_GROUP_TOP_N = 10
export const ATTRIBUTION_GROUP_MEMBER_LIMIT = 8
export const ATTRIBUTION_KILL_MEMBER_LIMIT = 256
export const ATTRIBUTION_REFRESH_MS = 30000
export const ATTRIBUTION_MAX_AGE_MS = 60000
export const ATTRIBUTION_MIN_TRACK_BYTES = 1 * GIB
export const RESIDENT_WINDOW_MS = 5 * 60 * 1000
export const RESIDENT_NOTICE_MS = 30 * 60 * 1000
export const RESIDENT_GROW_MB = 512
export const RESTART_GATE_MIN_SHARE_PCT = 20

export const SYSTEM_INFO_REFRESH_MS = 5 * 60 * 1000
export const CRASH_HISTORY_REFRESH_MS = 10 * 60 * 1000
export const CRASH_HISTORY_DAYS = 7
export const CRASH_HISTORY_LIMIT = 20

export const RESUME_WINDOW_MS = 12 * 60 * 60 * 1000
export const RESUME_QUIET_MS = 20000
export const RESUME_MAX_ATTEMPTS = 2
export const RESUME_ATTEMPT_RESET_MS = 60 * 60 * 1000
export const RESUME_SCAN_DELAYS_MS = [20000, 60000, 180000, 600000]
export const RESUME_MAX_CHILD_INSPECTS = 100
export const RESUME_LEDGER_ITEMS = 10

export const PLUGIN_WINDOW_MS = 20000
export const PLUGIN_WINDOW_MIN_MS = 5000
export const PLUGIN_WINDOW_MAX_MS = 120000
export const PLUGIN_SAMPLE_MINUTES = 15
export const PLUGIN_SAMPLE_MINUTES_MIN = 5
export const PLUGIN_SAMPLE_MINUTES_MAX = 120
export const PLUGIN_LEAK_MB = 32
export const PLUGIN_LEAK_MB_MIN = 8
export const PLUGIN_LEAK_MB_MAX = 512
export const PLUGIN_MAX_WINDOWS = 48
export const PLUGIN_HISTORY_ITEMS = 24
export const PLUGIN_BASELINE_DELAY_MS = 45000
export const PLUGIN_INVENTORY_REFRESH_MS = 10 * 60 * 1000
export const PLUGIN_TOP_N = 8
export const PLUGIN_MIN_SPAN_MS = 10 * 60 * 1000
export const PLUGIN_STRUCTURAL_GROWTH = 5
// V8 samples every N allocated bytes. 4 KiB was far too eager on a 0.3.0 host
// (hundreds of MB of live session data); 32 KiB is V8's own default and cuts
// the profile volume by 8x while keeping per-package attribution meaningful.
export const PLUGIN_SAMPLING_INTERVAL = 32768
export const PLUGIN_FILE = 'plugin-memory.json'
export const PLUGIN_RELOAD_ITEMS = 10
export const HEAP_PROFILE_PREFIX = 'heap-profile-'
export const HEAP_SNAPSHOT_PREFIX = 'heap-snapshot-'
export const SNAPSHOT_DIFF_MAX_BYTES = 1536 * 1024 * 1024
export const SNAPSHOT_DIFF_MAX_NODES = 40_000_000
export const SNAPSHOT_DIFF_TIMEOUT_MS = 120_000
export const SNAPSHOT_DIFF_TOP = 10

export const BLACKBOX_FILE = 'blackbox.json'
export const BLACKBOX_POINTS = 12
export const BLACKBOX_MIN_GAP_MS = 4000

export const CRASH_TRAIL_WINDOW_MS = 2 * 60 * 1000
export const CRASH_TRAIL_POINTS = 12

export const HEAP_NEAR_LIMIT_PCT = 90
export const HEAP_NEAR_RECOVER_PCT = 85
export const HEAP_NEAR_SAMPLES = 3
export const HEAP_EXTERNAL_GROWTH_MB = 200
export const HEAP_EXTERNAL_MARK_MS = 60 * 1000
export const HEAP_EXTERNAL_SPAN_MS = 30 * 60 * 1000
export const HEAP_EXTERNAL_RATE_WINDOW_MS = 60 * 60 * 1000
export const HEAP_EXTERNAL_KEEP_MS = 2 * 60 * 60 * 1000
export const OOM_HEAP_RATIO_PCT = 95
export const OOM_EXTERNAL_MIN_BYTES = 1 * GIB
export const OOM_EXTERNAL_SHARE_PCT = 50

export const SAMPLING_CPU_PCT = 60
export const SAMPLING_COMMIT_GROWTH_MB = 256

// ETA to the critical line: a short rolling window of commit samples gets a
// least-squares slope. Short spikes are ignored; only a sustained climb is
// projected, and a projection farther than a day away is not worth a number.
export const ETA_WINDOW_MS = 10 * 60 * 1000
export const ETA_MIN_SPAN_MS = 2 * 60 * 1000
export const ETA_MIN_POINTS = 6
export const ETA_MIN_RATE_MB_PER_HOUR = 32
export const ETA_MAX_HORIZON_MS = 24 * 60 * 60 * 1000
export const ETA_SERIES_POINTS = 240
export const ETA_NOTICE_MAX_MINUTES = 120

// A whole program can add gigabytes while every single pid stays under the
// per-process growth floor (chrome.exe x32). Groups of one member are left to
// the per-pid resident watch so the same growth is not announced twice.
export const GROUP_WATCH_MIN_MEMBERS = 2

// Commit charge that no readable process accounts for. The remainder normally
// holds kernel paged/nonpaged pool, shared pagefile-backed sections and any
// process whose handle could not be opened, so it is explained, not blamed.
export const UNATTRIBUTED_MIN_BYTES = 1 * GIB
export const UNATTRIBUTED_SLACK_PCT = 0.05
export const UNATTRIBUTED_SLACK_BYTES = 512 * 1024 * 1024
export const UNATTRIBUTED_KERNEL_SHARE = 0.5
export const UNATTRIBUTED_CACHE_SHARE = 0.5
export const UNATTRIBUTED_CACHE_MIN_BYTES = 2 * GIB

// The crash report re-parses dumps only when the Windows crash count rises, and
// never more often than this, so a repeatedly failing probe cannot turn into a
// polling loop.
export const MINIDUMP_AUTO_REFRESH_MS = 5 * 60 * 1000

export const TREND_FILE = 'trend.json'
export const TREND_DAYS = 14
export const TREND_BUCKET_MS = 60 * 60 * 1000
export const TREND_REFRESH_MS = 10 * 60 * 1000
export const TREND_BINS = 50
export const TREND_BIN_PCT = 2
export const TREND_STATUS_BUCKETS = 96

export const SIGNAL_HANDLE_MS = 5000
export const SIGNAL_HANDLE_POINTS = 12
export const SIGNAL_WARNING_ITEMS = 20
export const SIGNAL_LOOP_RESOLUTION_MS = 20

// Health score: every component is reported with the number it was computed
// from, so the single 0-100 figure never has to be taken on faith.
export const HEALTH_GRADE_GOOD = 90
export const HEALTH_GRADE_FAIR = 75
export const HEALTH_GRADE_POOR = 50
export const HEALTH_LOOP_P99_GOOD_MS = 50
export const HEALTH_LOOP_P99_BAD_MS = 500
export const HEALTH_GROWTH_GOOD_MB_PER_HOUR = 64
export const HEALTH_GROWTH_BAD_MB_PER_HOUR = 512

// Advice list: one ordered, deduplicated list built from every other module.
export const ADVICE_MAX_ITEMS = 8

// Crashpad minidumps are parsed only when the user asks, and only after the
// directory probe says there is something to parse.
export const CRASHPAD_MAX_FILE_BYTES = 512 * 1024 * 1024
export const CRASHPAD_MAX_MODULES = 500
export const CRASHPAD_MAX_MEMORY_ENTRIES = 200_000
export const CRASHPAD_STATUS_FILES = 5

// Renderer heap total reported by the client. This is a total, never a
// per-plugin attribution: the renderer cannot see which plugin allocated.
export const RENDERER_REPORT_MIN_INTERVAL_MS = 30 * 1000
export const RENDERER_STALE_MS = 120 * 1000
export const RENDERER_SANITY_MAX_BYTES = 64 * 1024 * 1024 * 1024
export const HEALTH_RENDERER_WARN_BYTES = 1 * GIB
export const HEALTH_RENDERER_BAD_BYTES = 2 * GIB

// Incident snapshots: when pressure crosses into warning/critical, keep the
// attribution that was visible at that moment. The probe refreshes every 30 s,
// so a sample up to two minutes old is still the same episode; anything older
// is marked stale and refreshed in the background.
export const INCIDENT_FILE = 'incidents.json'
export const INCIDENT_LIMIT = 10
export const INCIDENT_STATUS_ITEMS = 5
export const INCIDENT_ATTRIBUTION_FRESH_MS = 2 * 60 * 1000
export const INCIDENT_TOP_GROUPS = 5

// Leftover DSH processes: a process under the DSH install root that is not in
// the current tree, was started before this Host, and whose parent chain ends
// at a dead pid. That last rule keeps a second, still-running DSH instance safe.
export const ORPHAN_MAX_ITEMS = 50
export const ORPHAN_SCAN_DELAY_MS = 20000
export const ORPHAN_STALE_MS = 10 * 60 * 1000
export const ORPHAN_MIN_AGE_MS = 60 * 1000
export const ORPHAN_KILL_MAX = 50
export const ORPHAN_ROOT_DEPTH = 4

// Pressure backoff: under critical commit pressure the watchdog stops adding
// its own heavy work (heap sampling windows, heap snapshots) until recovery.
export const PLUGIN_PRESSURE_RESUME_DELAY_MS = 60000

// A full V8 heap snapshot is synchronous and needs roughly ten times the live
// heap plus a file about twice its size (measured: 695 MiB heap -> 8.0 GiB
// private bytes, 1.4 GiB file). On a host whose heap is already large, letting
// the user click it means letting the watchdog kill the host, so it is refused
// instead. 12x is the measured cost rounded up; the absolute cap catches hosts
// with tiny commit headroom.
export const SNAPSHOT_COMMIT_FACTOR = 12
export const SNAPSHOT_HEAP_CAP_MB = 768
// Automatic sampling windows are skipped while the host is already heavy or
// the commit headroom is small; manual sampling stays available (it is much
// lighter than a snapshot) but is also clamped by the same interval.
export const AUTO_SAMPLE_HEAP_CAP_MB = 768
export const AUTO_SAMPLE_MIN_COMMIT_MB = 8192

// P0: diagnostic packages captured immediately before an automatic restart.
export const PRE_RESTART_DIR = 'pre-restart'
export const PRE_RESTART_LIMIT = 10
export const PRE_RESTART_TREE_WINDOW_MS = 30 * 1000

// P1: trend-based commit projection and the per-plugin leak suspicion score.
// The score is pure arithmetic over data that is already collected; no new
// probe is added. Weights add up to 100.
export const TREND_PROJECTION_BUCKETS = 8
export const TREND_PROJECTION_MIN_BUCKETS = 3
export const TREND_PROJECTION_MIN_SLOPE_PCT_PER_HOUR = 0.2
export const TREND_PROJECTION_MAX_HOURS = 24
export const LEAK_SCORE_WEIGHT_RETENTION = 40
export const LEAK_SCORE_WEIGHT_GROWTH = 40
export const LEAK_SCORE_WEIGHT_LOOP = 20
export const LEAK_SCORE_GROWTH_MB_PER_HOUR = 32
export const LEAK_SCORE_LOOP_GOOD_MS = 50
export const LEAK_SCORE_LOOP_BAD_MS = 500
export const LEAK_SCORE_LIMIT = 12

// P2: renderer-side per-plugin sampling reported by client plugins.
export const RENDERER_SAMPLER_INTERVAL_MS = 30 * 1000
export const RENDERER_SAMPLE_LIMIT = 120
export const RENDERER_PLUGIN_NAME_MAX = 80

// P3: graded remediation before escalating to the two-stage restart handoff.
export const GENTLE_GC_WAIT_MS = 2 * SAMPLE_INTERVAL_MS
export const ACTION_STATS_FILE = 'auto-actions.json'
export const ACTION_STATS_LIMIT = 50

// P4: explicit event timestamps on the trend line, kept alongside the buckets.
export const TREND_EVENT_MARKS = 200
