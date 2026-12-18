import test from 'node:test'
import assert from 'node:assert/strict'
import { GuardRuntime } from '../lib/runtime.js'
import { normalizeAttribution } from '../lib/attribution.js'
import { ATTRIBUTION_MAX_AGE_MS, COOLDOWN_MS, RESUME_SCAN_DELAYS_MS, STALE_AFTER_MS, STALE_NOTICE_DELAY_MS } from '../lib/constants.js'
import { GENTLE_SETTLE_MS } from '../lib/auto-actions.js'
import { driveToCritical, driveToWarning, makeClock, makeTempDir, primeNormal, sample, settle, GIB } from './helpers.js'

const MIB = 1024 * 1024

function fakeCollector() {
  return {
    started: 0,
    stopped: 0,
    start() {
      this.started += 1
    },
    async stop() {
      this.stopped += 1
    },
    state() {
      return {
        running: true,
        pid: 777,
        restarts: 0,
        lastSampleAt: null,
        lastError: null,
        lastExit: null,
        nextRestartInMs: null,
      }
    },
  }
}

function fakeHandoff({ prepareResult = { ok: true }, verified = { status: 'verified' }, frozen = { status: 'frozen' } } = {}) {
  const calls = []
  return {
    calls,
    prepare: async (options) => {
      calls.push({ type: 'prepare', options })
      return prepareResult
    },
    waitForVerified: async () => {
      calls.push({ type: 'waitForVerified' })
      return verified
    },
    writeGo: async () => {
      calls.push({ type: 'writeGo' })
    },
    waitForFrozen: async () => {
      calls.push({ type: 'waitForFrozen' })
      return frozen
    },
    abort: async (reason) => {
      calls.push({ type: 'abort', reason })
    },
    checkCapability: async () => ({ ok: true }),
  }
}

async function harness(options = {}) {
  const temp = await makeTempDir()
  const clock = makeClock()
  const intervalRecords = []
  const timeoutRecords = []
  const activity = { current: { idle: true, reason: null } }
  const handoff = fakeHandoff(options.handoff)
  const collector = fakeCollector()
  const rawConfig = { autoRestart: options.autoRestart ?? true }
  // P3 graded remediation is on in production but off in the legacy harness so
  // these restart-flow assertions keep testing the two-stage handoff directly.
  rawConfig.gradedRemediation = options.gradedRemediation ?? false
  rawConfig.orphanScan = options.orphanScan ?? false
  if (options.restartGatePct !== undefined) rawConfig.restartGatePct = options.restartGatePct
  if (options.resumeAfterCrash !== undefined) rawConfig.resumeAfterCrash = options.resumeAfterCrash
  const attributionProbe =
    options.attribution === null
      ? async () => ({ ok: false, at: clock.now, error: 'probe failed', sharePct: null, dshBytes: null, top: [] })
      : typeof options.attribution === 'function'
        ? options.attribution
        : async () => ({
            ok: true,
            at: clock.now,
            sampledAt: clock.now,
            error: null,
            systemCommitUsed: 40 * GIB,
            dshBytes: 30 * GIB,
            dshCount: 4,
            sharePct: options.sharePct ?? 75,
            top: [{ pid: 1, parentPid: null, name: 'DeepSeek Harness.exe', bytes: 20 * GIB, dsh: true }],
          })
  const processRef = {
    pid: 4242,
    connected: true,
    disconnects: 0,
    disconnect() {
      this.disconnects += 1
      this.connected = false
    },
    memoryUsage() {
      return { rss: 128 * 1024 * 1024, heapUsed: options.heapUsed ?? 256 * MIB }
    },
  }
  const deps = {
    guardDir: temp.dir,
    collector,
    handoff,
    store: undefined,
    capabilityCheck: async () => options.capability ?? { ok: true, checkedAt: clock.now },
    activity: async () => ({ ...activity.current, checkedAt: clock.now }),
    setInterval: (fn, ms) => {
      const record = { fn, ms, cleared: false }
      intervalRecords.push(record)
      return record
    },
    clearInterval: (record) => {
      record.cleared = true
    },
    setTimeout: (fn, ms) => {
      const record = { fn, ms, cleared: false }
      timeoutRecords.push(record)
      return record
    },
    clearTimeout: (record) => {
      record.cleared = true
    },
    attributionProbe,
    systemProbe:
      options.systemProbe ??
      (async () => ({
        ok: true,
        at: clock.now,
        error: null,
        systemDrive: 'C:',
        automaticManaged: false,
        commitUsed: 30 * GIB,
        commitLimit: 44 * GIB,
        physicalTotal: 32 * GIB,
        physicalAvailable: 8 * GIB,
        pagefileTotalBytes: 10 * GIB,
        usedPct: 68.2,
        pagefiles: [{ path: 'D:\\pagefile.sys', currentMb: 10000, initialMb: null, maximumMb: null, exists: true, systemVolume: false }],
        advice: [{ code: 'pagefile.ok', severity: 'ok', suggestionMb: null, pagefileMb: 10000, headroomMb: 12288 }],
      })),
    crashProbe:
      options.crashProbe ??
      (async () => ({
        ok: true,
        at: clock.now,
        error: null,
        days: 7,
        limit: 20,
        logDir: 'logs',
        items: [],
        crashCount: 0,
        eventCount: 0,
      })),
    sessionController: options.sessionController,
    resume: options.resume,
  }
  if (options.heapWatch !== undefined) deps.heapWatch = options.heapWatch
  if (options.crashpadProbe !== undefined) deps.crashpadProbe = options.crashpadProbe
  if (options.rendererHeap !== undefined) deps.rendererHeap = options.rendererHeap
  if (options.forceGc !== undefined) deps.forceGc = options.forceGc
  if (options.pluginManager !== undefined) deps.pluginManager = options.pluginManager
  // P0 capture performs real disk I/O; legacy restart-flow tests stay
  // deterministic with a stub. The P0 test opts into the real implementation.
  deps.preRestart = options.preRestart ?? {
    capture: async () => ({ ok: true, directory: 'pre-restart/stub' }),
    list: () => [],
  }
  if (options.runJson !== undefined) deps.runJson = options.runJson
  if (options.pluginMemory !== undefined) deps.pluginMemory = options.pluginMemory
  if (options.orphanProbe !== undefined) deps.orphanProbe = options.orphanProbe
  const rt = new GuardRuntime({
    ctx: { get: () => undefined },
    rawConfig,
    deps,
    now: () => clock.now,
    supported: options.supported ?? true,
    platform: options.platform ?? 'win32',
    arch: options.arch ?? 'x64',
    processRef,
    sessionId: 'test-session',
    version: '0.1.0',
  })
  await rt.start()
  await settle()
  await settle()

  async function feed(pct, { advance = 5000, limit } = {}) {
    clock.advance(advance)
    rt.onSample(sample(pct, clock.now, limit === undefined ? undefined : { limit }))
    await settle()
    await settle()
  }

  async function tickAfter(ms = 1000) {
    clock.advance(ms)
    await rt.tick()
    await settle()
  }

  async function cleanup() {
    await rt.dispose()
    await temp.cleanup()
  }

  return {
    rt,
    clock,
    handoff,
    collector,
    processRef,
    rawConfig,
    activity,
    intervalRecords,
    timeoutRecords,
    feed,
    tickAfter,
    cleanup,
  }
}

test('warning never arms automatic restart', async () => {
  const h = await harness()
  await driveToWarning(h.feed)
  assert.equal(h.rt.machine.state, 'warning')
  await h.tickAfter()
  assert.equal(h.rt.pending, null)
  assert.equal(h.handoff.calls.length, 0)
  const status = h.rt.status()
  assert.equal(status.pressure.state, 'warning')
  assert.equal(status.action.state, 'observing')
  await h.cleanup()
})

test('critical waits for three idle checks and a grace period, then hands off', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  assert.equal(h.rt.pending.phase, 'waiting')
  assert.equal(h.rt.status().action.state, 'waiting')

  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'confirming')
  assert.equal(h.handoff.calls.length, 0)

  await h.tickAfter(1000)
  assert.equal(h.handoff.calls.length, 0)
  await h.tickAfter(1000)

  assert.equal(h.handoff.calls.filter((call) => call.type === 'prepare').length, 1)
  assert.equal(h.handoff.calls.filter((call) => call.type === 'writeGo').length, 1)
  assert.equal(h.handoff.calls.filter((call) => call.type === 'waitForFrozen').length, 1)
  assert.equal(h.rt.handoffStarted, true)
  assert.ok(h.rt.cooldownUntil > h.clock.now)
  assert.equal(h.rt.attemptedEpisodeId, h.rt.machine.episodeId)
  assert.equal(h.rt.status().action.state, 'handoff')
  assert.equal(h.rt.status().action.cancelable, false)
  assert.equal(h.timeoutRecords.length, 1)
  h.timeoutRecords[0].fn()
  assert.equal(h.processRef.disconnects, 1)
  await h.cleanup()
})

test('a second performHandoff entry is ignored while one is in flight', async () => {
  const h = await harness()
  let prepareCalls = 0
  let release
  h.handoff.prepare = async () => {
    prepareCalls += 1
    await new Promise((resolve) => { release = resolve })
    return { ok: false, reason: 'test stop' }
  }

  const first = h.rt.performHandoff(null)
  for (let i = 0; i < 10 && prepareCalls === 0; i += 1) await settle()
  assert.equal(prepareCalls, 1)

  const second = h.rt.performHandoff(null)
  await settle()
  assert.equal(prepareCalls, 1)
  assert.equal(h.rt.notices.filter((notice) => notice.code === 'restart.attempt').length, 1)

  release()
  await Promise.all([first, second])
  assert.equal(h.rt.handoffActive, false)
  await h.cleanup()
})

test('a sample arriving during an in-flight evaluation does not start a second handoff', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  h.rt.pending.phase = 'confirming'
  h.rt.pending.graceUntil = 0
  h.rt.pending.lastCheckAt = 0

  let activityCalls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  h.rt.deps.activity = async () => {
    activityCalls += 1
    await gate
    return { idle: true, checkedAt: h.clock.now }
  }

  h.clock.advance(1000)
  h.rt.onSample(sample(96, h.clock.now))
  for (let i = 0; i < 10 && activityCalls === 0; i += 1) await settle()
  assert.equal(activityCalls, 1)

  // 原竞态：下一秒 tick / 下一条样本会在那条 await 期间再进一次 evaluate，各发起一次 performHandoff。
  h.clock.advance(1000)
  await h.rt.tick()
  assert.equal(activityCalls, 1)

  release()
  for (let i = 0; i < 100 && !h.rt.handoffStarted; i += 1) await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(h.handoff.calls.filter((call) => call.type === 'prepare').length, 1)
  assert.equal(h.rt.handoffStarted, true)
  await h.cleanup()
})

test('busy activity holds the pending restart and reminds after five minutes', async () => {
  const h = await harness()
  h.activity.current = { idle: false, reason: 'agent-running' }
  await driveToCritical(h.feed)
  assert.equal(h.rt.pending.phase, 'waiting')

  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'waiting')
  assert.equal(h.rt.pending.idleStreak, 0)
  assert.equal(h.handoff.calls.length, 0)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'action.waiting'))

  const before = h.rt.notices.filter((notice) => notice.code === 'action.waitingReminder').length
  for (let i = 0; i < 61; i += 1) await h.feed(96)
  const after = h.rt.notices.filter((notice) => notice.code === 'action.waitingReminder').length
  assert.equal(after, before + 1)
  assert.equal(h.rt.pending.phase, 'waiting')
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('recovering to normal cancels the pending restart', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  assert.notEqual(h.rt.pending, null)

  await h.feed(70)
  await h.feed(70)
  await h.feed(70)
  assert.equal(h.rt.machine.state, 'warning')
  assert.equal(h.rt.pending, null)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'action.canceled.recovered'))

  await h.feed(70)
  await h.feed(70)
  await h.feed(70)
  assert.equal(h.rt.machine.state, 'normal')
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('the user can cancel the pending action, and cancel is idempotent', async () => {
  const h = await harness()
  await driveToCritical(h.feed)

  const first = await h.rt.cancel()
  assert.deepEqual(first, { ok: true, canceled: true })
  assert.equal(h.rt.pending, null)
  assert.equal(h.rt.canceledEpisodeId, h.rt.machine.episodeId)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'action.canceled.user'))

  const second = await h.rt.cancel()
  assert.deepEqual(second, { ok: true, canceled: false })

  await h.tickAfter()
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('a new task during the grace period cancels confirmation and returns to waiting', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'confirming')

  h.activity.current = { idle: false, reason: 'agent-queued' }
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'waiting')
  assert.equal(h.rt.pending.graceUntil, 0)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'action.confirmationCanceled'))
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('automatic restart off never arms and turning it off cancels pending work', async () => {
  const off = await harness({ autoRestart: false })
  await driveToCritical(off.feed)
  assert.equal(off.rt.machine.state, 'critical')
  assert.equal(off.rt.pending, null)
  assert.equal(off.handoff.calls.length, 0)
  assert.equal(off.rt.status().autoRestart.enabled, false)
  await off.cleanup()

  const on = await harness({ autoRestart: true })
  await driveToCritical(on.feed)
  assert.notEqual(on.rt.pending, null)
  on.rawConfig.autoRestart = false
  on.rt.onConfigUpdate(['autoRestart'])
  assert.equal(on.rt.pending, null)
  assert.ok(on.rt.notices.some((notice) => notice.code === 'action.canceled.disabled'))
  assert.ok(on.rt.notices.some((notice) => notice.code === 'settings.autoRestart' && notice.params.enabled === false))
  await on.cleanup()
})

test('an unavailable helper capability blocks arming and is reported', async () => {
  const h = await harness({ capability: { ok: false, reason: 'helper is inside a job', checkedAt: 1 } })
  assert.equal(h.rt.capability.state, 'unavailable')
  assert.ok(h.rt.notices.some((notice) => notice.code === 'capability.unavailable'))
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  assert.equal(h.rt.pending, null)
  assert.equal(h.handoff.calls.length, 0)
  assert.equal(h.rt.status().autoRestart.capability.ok, false)
  await h.cleanup()
})

test('a failed handoff sets a 30-minute cooldown and never retries the same episode', async () => {
  const h = await harness({ handoff: { prepareResult: { ok: false, reason: 'inspect: Host identity mismatch' } } })
  await driveToCritical(h.feed)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)

  assert.equal(h.handoff.calls.filter((call) => call.type === 'prepare').length, 1)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'restart.failed'))
  assert.equal(h.rt.status().action.state, 'cooldown')
  assert.ok(h.rt.status().cooldown.active)
  const cooldownRemaining = h.rt.cooldownUntil - h.clock.now
  assert.ok(cooldownRemaining > COOLDOWN_MS - 10_000)
  assert.equal(h.rt.attemptedEpisodeId, h.rt.machine.episodeId)

  await h.feed(96)
  await h.tickAfter(1000)
  assert.equal(h.handoff.calls.filter((call) => call.type === 'prepare').length, 1)

  h.clock.advance(COOLDOWN_MS + 60_000)
  await h.tickAfter(1000)
  assert.equal(h.handoff.calls.filter((call) => call.type === 'prepare').length, 1)

  await h.feed(70)
  await h.feed(70)
  await h.feed(70)
  assert.equal(h.rt.machine.state, 'normal')
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'waiting')
  await h.cleanup()
})

test('a stale sample drops to unknown, cancels pending work and never restarts', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  assert.notEqual(h.rt.pending, null)

  h.clock.advance(STALE_AFTER_MS + 1000)
  await h.rt.tick()
  await settle()

  assert.equal(h.rt.machine.state, 'unknown')
  assert.equal(h.rt.pending, null)
  assert.equal(h.rt.notices.some((notice) => notice.code === 'pressure.unknown'), false, 'the stale notice is deferred, not immediate')
  const blip = h.timeoutRecords.find((record) => record.ms === STALE_NOTICE_DELAY_MS)
  assert.ok(blip, 'a deferred stale notice must be armed')
  blip.fn()
  assert.ok(h.rt.notices.some((notice) => notice.code === 'pressure.unknown'))
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('a short sample delay that recovers in time is counted but never toasted', async () => {
  const h = await harness()
  await primeNormal(h.feed)
  const noticesBefore = h.rt.notices.length

  h.clock.advance(STALE_AFTER_MS + 1000)
  await h.rt.tick()
  await settle()
  assert.equal(h.rt.machine.state, 'unknown')

  for (let index = 0; index < 3; index += 1) await h.feed(70)
  assert.equal(h.rt.machine.state, 'normal')
  assert.equal(h.rt.notices.length, noticesBefore, 'neither the blip nor its recovery may toast')
  assert.equal(h.rt.staleBlips, 1)
  const blip = h.timeoutRecords.find((record) => record.ms === STALE_NOTICE_DELAY_MS)
  assert.equal(blip.cleared, true)
  await h.cleanup()
})

test('unsupported platforms keep monitoring off and never arm', async () => {
  const temp = await makeTempDir()
  const clock = makeClock()
  const collector = fakeCollector()
  const handoff = fakeHandoff()
  const deps = {
    guardDir: temp.dir,
    collector,
    handoff,
    capabilityCheck: async () => ({ ok: false, reason: 'unsupported' }),
    activity: async () => ({ idle: true, reason: null, checkedAt: clock.now }),
    setInterval: () => ({ cleared: false }),
    clearInterval: () => {},
    setTimeout: () => ({ cleared: false }),
    clearTimeout: () => {},
  }
  const rt = new GuardRuntime({
    ctx: { get: () => undefined },
    rawConfig: { autoRestart: true },
    deps,
    now: () => clock.now,
    supported: false,
    platform: 'linux',
    arch: 'x64',
    processRef: { pid: 1, memoryUsage: () => ({ rss: 1 }) },
    sessionId: 'unsupported',
  })
  await rt.start()
  await settle()
  assert.equal(collector.started, 0)
  const feed = async (pct) => {
    clock.advance(5000)
    rt.onSample(sample(pct, clock.now))
    await settle()
    await settle()
  }
  await driveToCritical(feed)
  assert.equal(rt.machine.state, 'critical')
  await rt.tick()
  assert.equal(rt.pending, null)
  assert.equal(handoff.calls.length, 0)
  const status = rt.status()
  assert.equal(status.platform.supported, false)
  assert.equal(status.platform.platform, 'linux')
  assert.equal(status.collector.running, false)
  await rt.dispose()
  await temp.cleanup()
})

test('status exposes the documented fields and reports notices and errors', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  await h.tickAfter(1000)
  const status = h.rt.status()

  assert.equal(status.ok, true)
  assert.equal(status.plugin.name, 'dsh-memory-watchdog')
  assert.equal(status.plugin.hostPid, 4242)
  assert.equal(status.plugin.hostRss, 128 * 1024 * 1024)
  assert.equal(status.autoRestart.enabled, true)
  assert.equal(status.autoRestart.capability.ok, true)
  assert.equal(status.pressure.state, 'critical')
  assert.equal(typeof status.pressure.pct, 'number')
  assert.equal(typeof status.pressure.availableCommit, 'number')
  assert.equal(status.pressure.stale, false)
  assert.equal(status.action.state, 'waiting')
  assert.equal(status.action.cancelable, true)
  assert.equal(status.activity.idle, true)
  assert.equal(status.collector.pid, 777)
  assert.ok(Array.isArray(status.notices))
  assert.equal(status.episode.attempted, false)
  assert.equal(status.handoff.started, false)

  h.rt.onCollectorError({ kind: 'malformed', message: 'bad line' })
  h.rt.onCollectorError({ kind: 'malformed', message: 'bad line again' })
  const malformedNotices = h.rt.notices.filter((notice) => notice.code === 'collector.malformed')
  assert.equal(malformedNotices.length, 1)
  assert.match(h.rt.status().lastError.message, /malformed/)
  await h.cleanup()
})

test('dispose clears timers, stops the collector and ignores further samples', async () => {
  const h = await harness()
  assert.equal(h.collector.started, 1)
  const tickRecord = h.intervalRecords[0]
  await h.rt.dispose()
  assert.equal(tickRecord.cleared, true)
  assert.equal(h.collector.stopped, 1)

  h.rt.onSample(sample(96, h.clock.now))
  assert.equal(h.rt.lastSample, null)
  await h.rt.dispose()
  assert.equal(h.collector.stopped, 1)
  await h.cleanup()
})

test('enabling auto restart runs a fresh capability check when needed', async () => {
  const h = await harness({ autoRestart: false, capability: { ok: false, reason: 'not checked', checkedAt: 1 } })
  assert.equal(h.rt.capability.ok, false)
  h.rawConfig.autoRestart = true
  h.rt.onConfigUpdate(['autoRestart'])
  await settle()
  await settle()
  assert.ok(h.rt.notices.some((notice) => notice.code === 'settings.autoRestart' && notice.params.enabled === true))
  await h.cleanup()
})

test('the restart gate holds back when DSH is not the main committer', async () => {
  const h = await harness({ sharePct: 5 })
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  assert.equal(h.rt.pending, null)
  const status = h.rt.status()
  assert.equal(status.gate.allowed, false)
  assert.equal(status.gate.code, 'gate.share-below')
  assert.equal(status.action.state, 'observing')
  assert.ok(h.rt.notices.some((notice) => notice.code === 'action.skipped.external'))
  assert.equal(h.rt.attemptedEpisodeId, h.rt.machine.episodeId)
  assert.equal(h.handoff.calls.length, 0)
  await h.cleanup()
})

test('the restart gate fails closed while attribution is unavailable', async () => {
  const h = await harness({ attribution: null })
  await driveToCritical(h.feed)
  assert.equal(h.rt.pending, null)
  assert.equal(h.rt.status().gate.code, 'gate.unavailable')
  assert.equal(h.rt.status().attribution.ok, false)
  await h.cleanup()
})

test('a gate of zero percent restarts even without attribution', async () => {
  const h = await harness({ attribution: null, restartGatePct: 0 })
  await driveToCritical(h.feed)
  assert.equal(h.rt.status().gate.code, 'gate.disabled')
  assert.equal(h.rt.pending.phase, 'waiting')
  await h.cleanup()
})

test('a gate that closes during confirmation aborts the handoff', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  assert.equal(h.rt.pending.phase, 'confirming')
  h.rt.attribution = {
    ok: true,
    at: h.clock.now,
    error: null,
    systemCommitUsed: 40 * GIB,
    dshBytes: GIB,
    dshCount: 1,
    sharePct: 2.5,
    top: [],
  }
  await h.tickAfter(1000)
  await h.tickAfter(1000)
  const aborts = h.handoff.calls.filter((call) => call.type === 'abort')
  assert.equal(aborts.length, 1)
  assert.equal(aborts[0].reason, 'restart gate blocked: gate.share-below')
  assert.equal(h.handoff.calls.filter((call) => call.type === 'writeGo').length, 0)
  assert.equal(h.rt.pending, null)
  assert.ok(
    h.rt.notices.some(
      (notice) => notice.code === 'action.canceled.recovered' && /gate/.test(String(notice.params.reason ?? '')),
    ),
  )
  await h.cleanup()
})

test('status exposes attribution, pagefile advice and the crash timeline', async () => {
  const h = await harness()
  assert.equal(h.rt.attribution.ok, true)
  await h.tickAfter(1000)
  const status = h.rt.status()
  assert.equal(status.attribution.ok, true)
  assert.equal(status.attribution.sharePct, 75)
  assert.equal(status.attribution.top[0].name, 'DeepSeek Harness.exe')
  assert.equal(status.gate.code, 'gate.passed')
  assert.equal(status.system.pagefiles[0].path, 'D:\\pagefile.sys')
  assert.deepEqual(status.system.advice.map((entry) => entry.code), ['pagefile.ok'])
  assert.equal(status.crashes.ok, true)
  assert.deepEqual(status.crashes.items, [])
  await h.cleanup()
})

test('status carries the health score and the merged advice list', async () => {
  const h = await harness()
  await h.tickAfter(1000)
  const status = h.rt.status()
  assert.equal(typeof status.health.score, 'number')
  assert.ok(status.health.score >= 0 && status.health.score <= 100)
  assert.equal(typeof status.health.grade, 'string')
  assert.equal(status.health.weights.pressure, 30)
  assert.equal(status.health.components.length, 6)
  assert.deepEqual(
    status.health.components.map((entry) => entry.key),
    ['pressure', 'growth', 'crashes', 'plugins', 'loop', 'renderer'],
  )
  assert.equal(status.advice.total, status.advice.items.length, 'a quiet system does not truncate')
  assert.ok(status.advice.items.some((entry) => entry.key === 'pagefile-ok'), 'the healthy pagefile verdict is not dropped')
  await h.cleanup()
})

test('the health score and the advice list read the same snapshot', async () => {
  const h = await harness()
  await driveToCritical(h.feed)
  const status = h.rt.status()
  const chunk = (key) => status.health.components.find((entry) => entry.key === key)
  const pressure = chunk('pressure')
  assert.equal(pressure.available, true)
  assert.ok(pressure.penalty > 0, 'a critical snapshot must cost pressure points')
  const advice = status.advice.items.find((entry) => entry.key === 'pressure-critical')
  assert.notEqual(advice, undefined)
  assert.equal(advice.value.pct, status.pressure.pct, 'the advice quotes the number the card shows')
  await h.cleanup()
})

test('a renderer heap report reaches the status and the score', async () => {
  const h = await harness()
  const first = h.rt.reportRenderer({ available: true, usedBytes: 3 * GIB, limitBytes: 4 * GIB })
  assert.equal(first.ok, true)
  assert.equal(first.accepted, true)
  const status = h.rt.status()
  assert.equal(status.renderer.available, true)
  assert.equal(status.renderer.usedBytes, 3 * GIB)
  const rendererChunk = status.health.components.find((entry) => entry.key === 'renderer')
  assert.equal(rendererChunk.available, true)
  assert.ok(status.advice.items.some((entry) => entry.key === 'renderer-heap'))

  const throttled = h.rt.reportRenderer({ available: true, usedBytes: 1 * GIB })
  assert.equal(throttled.accepted, false)
  assert.equal(throttled.reason, 'throttled')
  await h.cleanup()
})

test('minidump scans are cached, guarded against re-entry and fail closed', async () => {
  let release = null
  let hang = false
  const h = await harness({
    crashpadProbe: async () => {
      if (hang) await new Promise((resolve) => { release = resolve })
      return { available: false, reason: 'not-found', dumps: [] }
    },
  })
  assert.deepEqual(h.rt.status().minidumps, { available: false, reason: 'not-scanned', dumps: [] })

  const first = await h.rt.inspectMinidumps()
  assert.equal(first.ok, true)
  assert.equal(h.rt.status().minidumps.reason, 'not-found')

  hang = true
  const running = h.rt.inspectMinidumps()
  await settle()
  const busy = await h.rt.inspectMinidumps()
  assert.equal(busy.ok, false)
  assert.equal(busy.code, 'minidump-busy')
  release()
  assert.equal((await running).ok, true)
  await h.cleanup()
})

test('a failing minidump probe records the error instead of throwing', async () => {
  const h = await harness({
    crashpadProbe: async () => {
      throw new Error('probe exploded')
    },
  })
  const result = await h.rt.inspectMinidumps()
  assert.equal(result.ok, false)
  assert.match(result.error, /probe exploded/)
  assert.equal(h.rt.status().lastError.source, 'crashpad')
  await h.cleanup()
})

test('a crash record triggers one automatic dump scan and an incident report', async () => {
  const scans = []
  const h = await harness({
    crashProbe: async () => ({
      ok: true,
      at: 1,
      error: null,
      days: 7,
      limit: 20,
      logDir: 'logs',
      items: [{ at: 5, code: 'crash.renderer-oom', module: 'node.exe', oom: { oomClass: 'oom-heap' } }],
      crashCount: 1,
      eventCount: 0,
    }),
    crashpadProbe: async () => {
      scans.push(1)
      return {
        available: true,
        reason: null,
        dir: 'C:\\dumps',
        checked: [{ dir: 'C:\\dumps', ok: true, error: null }],
        total: 1,
        dumps: [
          {
            ok: true,
            path: 'C:\\dumps\\a.dmp',
            bytes: 6 * MIB,
            modifiedAt: 5,
            crashAt: 5,
            exception: { threadId: 1, code: '0xc0000017', address: '0', label: 'STATUS_NO_MEMORY' },
            modules: { total: 2, top: [{ name: 'node.exe', size: 64 * MIB }], truncated: false },
            memory: { entries: 1, total: 1, committedBytes: GIB, reservedBytes: GIB, truncated: false },
          },
        ],
      }
    },
  })
  await h.tickAfter(1000)
  await settle()
  assert.equal(scans.length, 1, 'the first crash record triggers one dump scan')
  assert.equal(h.rt.status().minidumps.available, true)
  assert.equal(h.rt.status().report.available, true)

  const report = h.rt.incidentReport()
  assert.equal(report.ok, true)
  assert.match(report.text, /STATUS_NO_MEMORY/)
  assert.match(report.text, /crash\.renderer-oom/)

  await h.tickAfter(1000)
  await settle()
  assert.equal(scans.length, 1, 'the automatic scan is throttled, not polled')
  await h.cleanup()
})

test('samples and pressure transitions feed the long-term trend', async () => {
  const h = await harness()
  assert.notEqual(h.rt.trend, null, 'the trend log is wired into the runtime')
  await driveToWarning(h.feed)
  const status = h.rt.status()
  assert.notEqual(status.trend, null)
  assert.equal(status.trend.ok, true)
  assert.ok(status.trend.sampleCount >= 6, 'every accepted sample becomes a trend point')
  assert.equal(status.trend.buckets.length, 1, 'samples a few seconds apart land in one hourly bucket')
  const bucket = status.trend.buckets[0]
  assert.equal(bucket.max, 82)
  assert.equal(bucket.warnings, 1, 'the warning transition is counted once')
  assert.equal(bucket.actions, 0)
  await h.cleanup()
})

test('crash resume scans are scheduled after startup and follow the deferred deadline', async () => {
  let handle = null
  const scans = []
  const resume = {
    enabled: false,
    setEnabled(value) {
      this.enabled = value === true
    },
    state() {
      return { enabled: this.enabled, scanning: false, lastScanAt: null, lastScan: null, ledger: [] }
    },
    scanNow() {
      scans.push(1)
      const deferred = scans.length === 1
      return Promise.resolve({
        ok: true,
        at: handle.clock.now,
        code: null,
        error: null,
        resumed: deferred ? 0 : 1,
        candidates: 1,
        deferred: deferred ? [{ sessionId: 's1', dueAt: handle.clock.now + 30000 }] : [],
        nextDueAt: deferred ? handle.clock.now + 30000 : null,
        actions: [],
        skipped: [],
      })
    },
  }
  handle = await harness({ resumeAfterCrash: true, resume })
  assert.equal(resume.enabled, true)
  const first = handle.timeoutRecords.find((record) => record.ms === RESUME_SCAN_DELAYS_MS[0])
  assert.ok(first, 'a startup resume scan is scheduled')

  first.fn()
  await settle()
  await settle()
  assert.equal(scans.length, 1)
  const rearmed = handle.timeoutRecords[handle.timeoutRecords.length - 1]
  assert.equal(rearmed.cleared, false)
  assert.equal(rearmed.ms, 30000)

  rearmed.fn()
  await settle()
  await settle()
  assert.equal(scans.length, 2)
  const nextRound = handle.timeoutRecords[handle.timeoutRecords.length - 1]
  assert.equal(nextRound.ms, RESUME_SCAN_DELAYS_MS[1] - RESUME_SCAN_DELAYS_MS[0])

  handle.rawConfig.resumeAfterCrash = false
  handle.rt.onConfigUpdate(['resumeAfterCrash'])
  assert.equal(resume.enabled, false)
  assert.equal(nextRound.cleared, true)
  assert.ok(handle.rt.notices.some((notice) => notice.code === 'settings.resume' && notice.params.enabled === false))
  await handle.cleanup()
})

test('a resume scan is not scheduled while crash resume is off', async () => {
  const h = await harness()
  assert.equal(h.rt.resumeEnabled(), false)
  assert.equal(h.timeoutRecords.length, 0)
  assert.equal(h.rt.status().resume.enabled, false)
  await h.cleanup()
})

test('a resident process that keeps growing is named and rate limited', async () => {
  const MIB = 1024 * 1024
  const series = [2048, 3072, 3072, 5000]
  let calls = 0
  const h = await harness({
    autoRestart: false,
    attribution: async () => {
      const mb = series[Math.min(calls, series.length - 1)]
      calls += 1
      return {
        ok: true,
        ts: 1,
        systemCommitUsed: 40 * GIB,
        dsh: { bytes: 2 * GIB, count: 3 },
        top: [{ pid: 7, parentPid: 1, name: 'node.exe', bytes: mb * MIB, dsh: false, exePath: 'E:\\nodejs\\node.exe', ageMin: 40 }],
      }
    },
  })
  assert.equal(h.rt.residentAlerts.length, 0)
  assert.equal(h.rt.residentTracked[7].baseBytes, 2048 * MIB)

  await h.tickAfter(6 * 60 * 1000)
  await settle()
  assert.equal(calls, 2)
  assert.equal(h.rt.residentAlerts.length, 1)
  const alert = h.rt.residentAlerts[0]
  assert.equal(alert.name, 'node.exe')
  assert.equal(alert.growthBytes, 1024 * MIB)
  assert.equal(alert.exePath, 'E:\\nodejs\\node.exe')
  assert.equal(h.rt.notices.filter((notice) => notice.code === 'attribution.resident-growing').length, 1)

  await h.tickAfter(6 * 60 * 1000)
  await settle()
  assert.equal(h.rt.residentAlerts.length, 1, 'no growth means no new alert')

  await h.tickAfter(31 * 60 * 1000)
  await settle()
  assert.equal(h.rt.residentAlerts.length, 2)
  const status = h.rt.status()
  assert.equal(status.residents.tracked, 1)
  assert.equal(status.residents.growMb, 512)
  assert.equal(status.residents.alerts.length, 2)
  assert.equal(status.residents.alerts[1].name, 'node.exe')
  await h.cleanup()
})

test('the growth threshold can be lowered from settings and reaches the runtime', async () => {
  const h = await harness({ autoRestart: false })
  assert.equal(h.rt.thresholds.residentGrowMb, 512)
  h.rawConfig.residentGrowMb = 128
  h.rt.onConfigUpdate(['residentGrowMb'])
  assert.equal(h.rt.thresholds.residentGrowMb, 128)
  assert.equal(h.rt.thresholds.residentGrowBytes, 128 * 1024 * 1024)
  await h.cleanup()
})

test('heap warnings fire once per episode and the heap snapshot is exposed', async () => {
  const fake = {
    nearLimit: true,
    rateMb: null,
    samples: 0,
    record() {
      this.samples += 1
    },
    status() {
      return {
        nearLimit: this.nearLimit,
        ratioPct: this.nearLimit ? 92 : 84,
        heapUsed: 920 * MIB,
        heapTotal: 1000 * MIB,
        rss: 1500 * MIB,
        externalBytes: null,
        arrayBuffersBytes: null,
        externalRateMbPerHour: this.rateMb,
        samples: 3,
        thresholds: { nearLimitPct: 90, recoverPct: 85, sampleCount: 3, externalGrowthMb: 200, externalSpanMs: 1800000 },
      }
    },
  }
  const h = await harness({ heapWatch: fake })
  await h.feed(50)
  await h.feed(51)
  let warnings = h.rt.status().notices.filter((notice) => notice.code === 'heap.near-limit')
  assert.equal(warnings.length, 1)
  assert.equal(warnings[0].params.pct, 92)
  assert.equal(h.rt.status().heap.nearLimit, true)
  assert.ok(fake.samples >= 2, 'live samples feed the watch')

  await h.feed(52)
  warnings = h.rt.status().notices.filter((notice) => notice.code === 'heap.near-limit')
  assert.equal(warnings.length, 1, 'no repeat while the episode lasts')

  fake.nearLimit = false
  await h.feed(40, { advance: 300_000 })
  fake.nearLimit = true
  await h.feed(41, { advance: 300_000 })
  assert.equal(h.rt.status().notices.filter((notice) => notice.code === 'heap.near-limit').length, 2)

  fake.nearLimit = false
  fake.rateMb = 250
  await h.feed(50)
  await h.feed(51)
  const growth = h.rt.status().notices.filter((notice) => notice.code === 'heap.external-growth')
  assert.equal(growth.length, 1)
  assert.equal(growth[0].params.rateMb, 250)
  await h.feed(52)
  assert.equal(h.rt.status().notices.filter((notice) => notice.code === 'heap.external-growth').length, 1)

  fake.rateMb = 50
  await h.feed(53)
  fake.rateMb = 250
  await h.feed(54)
  assert.equal(h.rt.status().notices.filter((notice) => notice.code === 'heap.external-growth').length, 2)
  await h.cleanup()
})

function killAttribution(clock) {
  const g = GIB
  return {
    ok: true,
    at: clock.now,
    top: [
      { pid: 9012, parentPid: null, name: 'chrome.exe', bytes: 8 * g, dsh: false },
      { pid: 9013, parentPid: null, name: 'node.exe', bytes: 6 * g, dsh: true },
      { pid: 4242, parentPid: null, name: 'code.exe', bytes: 2 * g, dsh: false },
    ],
    groups: [
      { name: 'chrome.exe', count: 1, bytes: 8 * g, dsh: false, dshBytes: 0, members: [{ pid: 9012, bytes: 8 * g, dsh: false }] },
      { name: 'node.exe', count: 1, bytes: 6 * g, dsh: true, dshBytes: 6 * g, members: [{ pid: 9013, bytes: 6 * g, dsh: true }] },
      { name: 'svchost.exe', count: 1, bytes: 2 * g, dsh: false, dshBytes: 0, members: [{ pid: 9014, bytes: 2 * g, dsh: false }] },
      { name: 'code.exe', count: 1, bytes: 2 * g, dsh: false, dshBytes: 0, members: [{ pid: 4242, bytes: 2 * g, dsh: false }] },
    ],
  }
}

test('kill only reaches listed third-party pids and re-checks through the helper', async () => {
  const calls = []
  const runJson = async (options) => {
    calls.push(options)
    return { ok: true, value: { ok: true, code: 'killed' } }
  }
  const h = await harness({ runJson })
  h.rt.attribution = killAttribution(h.clock)
  assert.equal((await h.rt.killProcess(9013)).code, 'dsh-process')
  assert.equal((await h.rt.killProcess(9014)).code, 'protected-process')
  assert.equal((await h.rt.killProcess(4242)).code, 'protected-process')
  assert.equal((await h.rt.killProcess(9099)).code, 'unknown-pid')
  assert.equal((await h.rt.killProcess(1)).code, 'invalid-pid')
  assert.equal(calls.length, 0)

  const killed = await h.rt.killProcess(9012)
  assert.equal(killed.ok, true)
  assert.equal(killed.name, 'chrome.exe')
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].args, ['-TargetPid', '9012', '-ExpectedName', 'chrome.exe'])
  assert.ok(h.rt.notices.some((notice) => notice.code === 'process.kill'))
  await h.cleanup()

  const refusing = await harness({ runJson: async () => ({ ok: true, value: { ok: false, code: 'name-mismatch' } }) })
  refusing.rt.attribution = killAttribution(refusing.clock)
  const refused = await refusing.rt.killProcess(9012)
  assert.equal(refused.ok, false)
  assert.equal(refused.code, 'name-mismatch')
  assert.ok(refusing.rt.notices.some((notice) => notice.code === 'process.kill.failed'))

  refusing.clock.advance(ATTRIBUTION_MAX_AGE_MS + 1000)
  assert.equal((await refusing.rt.killProcess(9012)).code, 'stale-attribution')
  await refusing.cleanup()
})

function groupFixture() {
  const g = GIB
  return [
    {
      name: 'chrome.exe',
      count: 2,
      bytes: 6 * g,
      dsh: false,
      dshBytes: 0,
      members: [
        { pid: 9012, bytes: 4 * g, dsh: false },
        { pid: 9020, bytes: 2 * g, dsh: false },
      ],
    },
    { name: 'node.exe', count: 1, bytes: 3 * g, dsh: true, dshBytes: 3 * g, members: [{ pid: 9013, bytes: 3 * g, dsh: true }] },
    { name: 'svchost.exe', count: 1, bytes: 2 * g, dsh: false, dshBytes: 0, members: [{ pid: 9014, bytes: 2 * g, dsh: false }] },
    {
      name: 'big.exe',
      count: 3,
      bytes: 5 * g,
      dsh: false,
      dshBytes: 0,
      members: [
        { pid: 9031, bytes: 3 * g, dsh: false },
        { pid: 9032, bytes: 2 * g, dsh: false },
      ],
    },
  ]
}

test('whole-program kill acts on the fresh probe and refuses DSH, system or truncated groups', async () => {
  const calls = []
  const attribution = async () => ({ ok: true, systemCommitUsed: 40 * GIB, dsh: { bytes: 3 * GIB, count: 1 }, groups: groupFixture() })
  const h = await harness({
    attribution,
    runJson: async (options) => {
      calls.push(options)
      return { ok: true, value: { ok: true, killed: 2, skipped: 0, failed: 0 } }
    },
  })
  assert.equal((await h.rt.killProcessGroup('node.exe')).code, 'dsh-process')
  assert.equal((await h.rt.killProcessGroup('svchost.exe')).code, 'protected-process')
  assert.equal((await h.rt.killProcessGroup('gone.exe')).code, 'unknown-name')
  assert.equal((await h.rt.killProcessGroup('big.exe')).code, 'group-truncated')
  assert.equal((await h.rt.killProcessGroup('')).code, 'invalid-name')
  assert.equal(calls.length, 0)

  const killed = await h.rt.killProcessGroup('chrome.exe')
  assert.equal(killed.ok, true)
  assert.equal(killed.killed, 2)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].args[0], '-PlanJson')
  assert.deepEqual(JSON.parse(calls[0].args[1]), [
    { pid: 9012, name: 'chrome.exe' },
    { pid: 9020, name: 'chrome.exe' },
  ])
  assert.ok(h.rt.notices.some((notice) => notice.code === 'process.killGroup'))
  await h.cleanup()

  const failing = await harness({
    attribution,
    runJson: async () => ({ ok: true, value: { ok: false, killed: 0, skipped: 2, failed: 0 } }),
  })
  const failed = await failing.rt.killProcessGroup('chrome.exe')
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'kill-failed')
  assert.ok(failing.rt.notices.some((notice) => notice.code === 'process.kill.failed'))
  await failing.cleanup()
})

test('whole-program kill accepts the already-normalized sample the real probe returns', async () => {
  const calls = []
  let sample = null
  const h = await harness({
    attribution: async () => sample,
    runJson: async (options) => {
      calls.push(options)
      return { ok: true, value: { ok: true, killed: 2, skipped: 0, failed: 0 } }
    },
  })
  // sampleAttribution hands back a normalized object; re-normalizing it used to
  // drop dshBytes and fail the sample, which surfaced as "stale process list".
  sample = normalizeAttribution(
    { ok: true, systemCommitUsed: 40 * GIB, dsh: { bytes: 3 * GIB, count: 1 }, groups: groupFixture() },
    { at: h.clock.now },
  )
  assert.equal(sample.ok, true)
  const killed = await h.rt.killProcessGroup('chrome.exe')
  assert.equal(killed.ok, true)
  assert.equal(killed.killed, 2)
  assert.equal(calls.length, 1)
  await h.cleanup()
})

function fakePluginMemory() {
  const pauses = []
  const state = { pauses, snapshots: 0 }
  return {
    pauses,
    get snapshots() {
      return state.snapshots
    },
    async load() {},
    start() {},
    async stop() {},
    setPressurePaused(value) {
      pauses.push(value === true)
      return value === true
    },
    status() {
      return {
        enabled: true,
        inspector: true,
        sampling: { enabled: true, pausedByPressure: pauses.at(-1) === true, pressureDefers: 0 },
        packages: [],
        reloads: [],
        radar: {},
        totals: {},
        inventory: { count: 0 },
      }
    },
    async sampleNow() {
      return { ok: true, window: { at: 1, totalBytes: 0 } }
    },
    async takeSnapshot() {
      state.snapshots += 1
      return { ok: true, path: 'heap-snapshot-test', bytes: 1024, elapsedMs: 5 }
    },
  }
}

test('warning and critical transitions freeze the attribution that was visible', async () => {
  const h = await harness({ orphanScan: false })
  h.rt.deps.attributionProbe = async () => ({
    ok: true,
    at: h.clock.now,
    sampledAt: h.clock.now,
    error: null,
    systemCommitUsed: 100 * GIB,
    dshBytes: 40 * GIB,
    dshCount: 5,
    sharePct: 40,
    top: [],
    groups: [
      { name: 'chrome.exe', count: 3, bytes: 25 * GIB, dsh: false, dshBytes: 0, members: [] },
      { name: 'DeepSeek Harness.exe', count: 2, bytes: 40 * GIB, dsh: true, dshBytes: 40 * GIB, members: [] },
    ],
  })
  await h.rt.refreshAttribution()
  await driveToWarning(h.feed)
  let status = h.rt.status()
  assert.equal(status.incidents.length, 1)
  assert.equal(status.incidents[0].to, 'warning')
  assert.equal(status.incidents[0].attributionState, 'fresh')
  assert.equal(status.incidents[0].attribution.groups[0].name, 'DeepSeek Harness.exe')

  await h.feed(96)
  await h.feed(96)
  await h.feed(96)
  status = h.rt.status()
  assert.equal(status.incidents.length, 2)
  assert.equal(status.incidents[1].to, 'critical')
  await h.cleanup()
})

test('critical pressure pauses plugin sampling and refuses heavy plugin actions', async () => {
  const pluginMemory = fakePluginMemory()
  const h = await harness({ pluginMemory, orphanScan: false })
  await driveToCritical(h.feed)
  assert.equal(pluginMemory.pauses.at(-1), true)
  const blocked = await h.rt.samplePlugins()
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'pressure-critical')
  assert.equal((await h.rt.snapshotPlugins()).code, 'pressure-critical')
  assert.equal((await h.rt.diffSnapshots()).code, 'pressure-critical')
  const status = h.rt.status()
  assert.equal(status.backoff.active, true)
  assert.equal(status.backoff.enabled, true)

  // Back to normal: the pause is lifted.
  await h.feed(60)
  await h.feed(60)
  await h.feed(60)
  assert.equal(pluginMemory.pauses.at(-1), false)
  assert.equal(h.rt.status().backoff.active, false)
  await h.cleanup()
})

test('a full heap snapshot is refused when the live heap is already large', async () => {
  const pluginMemory = fakePluginMemory()
  const h = await harness({ pluginMemory, orphanScan: false, heapUsed: 900 * MIB })
  await primeNormal(h.feed)

  const result = await h.rt.snapshotPlugins()
  assert.equal(result.ok, false)
  assert.equal(result.code, 'snapshot-too-large')
  assert.equal(pluginMemory.snapshots, 0, 'takeSnapshot must not run under the cap')

  const guard = h.rt.status().snapshotGuard
  assert.equal(guard.blocked, true)
  assert.equal(guard.reason, 'heap-cap')
  assert.equal(guard.heapUsed, 900 * MIB)

  await settle()
  assert.ok(h.rt.historyItems(20).some((entry) => entry.kind === 'snapshot-blocked'))
  await h.cleanup()
})

test('a full heap snapshot is refused when commit headroom cannot absorb it', async () => {
  const pluginMemory = fakePluginMemory()
  // 3 GiB commit limit at 70% leaves 0.9 GiB; a 200 MiB heap is predicted at 12x.
  const h = await harness({ pluginMemory, orphanScan: false, heapUsed: 200 * MIB })
  await h.feed(70, { limit: 3 * GIB })
  await h.feed(70, { limit: 3 * GIB })
  await h.feed(70, { limit: 3 * GIB })

  const result = await h.rt.snapshotPlugins()
  assert.equal(result.ok, false)
  assert.equal(result.code, 'snapshot-too-large')
  assert.equal(pluginMemory.snapshots, 0)
  const guard = h.rt.status().snapshotGuard
  assert.equal(guard.blocked, true)
  assert.equal(guard.reason, 'headroom')
  assert.equal(guard.needBytes, 200 * MIB * 12)
  await h.cleanup()
})

test('an allowed heap snapshot records start and end events', async () => {
  const pluginMemory = fakePluginMemory()
  const h = await harness({ pluginMemory, orphanScan: false, heapUsed: 200 * MIB })
  await primeNormal(h.feed)

  const result = await h.rt.snapshotPlugins()
  assert.equal(result.ok, true)
  assert.equal(pluginMemory.snapshots, 1)
  assert.equal(h.rt.status().snapshotGuard.blocked, false)

  await settle()
  const kinds = h.rt.historyItems(20).map((entry) => entry.kind)
  assert.ok(kinds.includes('snapshot-start'))
  assert.ok(kinds.includes('snapshot-end'))
  await h.cleanup()
})

test('a startup orphan scan lists leftovers and kill re-checks the exact identity', async () => {
  const hclock = makeClock()
  const items = [
    {
      pid: 9001,
      parentPid: 8000,
      name: 'DeepSeek Harness.exe',
      bytes: 2 * GIB,
      ageMin: 120,
      exePath: 'E:\\DeepSeek Harness\\DeepSeek Harness.exe',
      createdAt: '133000000000000000',
      startedAt: hclock.now - 7200000,
    },
  ]
  const calls = []
  const runJson = async (options) => {
    calls.push(options)
    return { ok: true, value: { ok: true, killed: 1, skipped: 0, failed: 0 } }
  }
  const h = await harness({
    orphanScan: true,
    runJson,
    orphanProbe: async () => ({
      ok: true,
      rootPath: 'E:\\DeepSeek Harness',
      hostStartedAt: hclock.now - 60000,
      scanned: 300,
      items,
    }),
  })
  const timer = h.timeoutRecords.find((record) => record.ms === 20000)
  assert.ok(timer, 'startup schedules the orphan scan')
  timer.fn()
  await settle()
  await settle()
  const status = h.rt.status()
  assert.equal(status.orphans.count, 1)
  assert.equal(status.orphans.stale, false)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'orphan.found' && notice.params.count === 1))

  const unknown = await h.rt.killOrphan(1234)
  assert.equal(unknown.code, 'unknown-orphan')
  assert.equal(calls.length, 0)

  const killed = await h.rt.killOrphan(9001)
  assert.equal(killed.ok, true)
  assert.equal(killed.killed, 1)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].script.endsWith('orphan-kill.ps1'), true)
  assert.ok(calls[0].args.join(' ').includes('133000000000000000'), 'the plan carries the exact creation time')
  assert.ok(h.rt.notices.some((notice) => notice.code === 'orphan.kill'))
  await h.cleanup()
})

test('a sustained climb exposes an ETA in the status payload', async () => {
  const h = await harness({ autoRestart: false })
  for (let index = 0; index < 48; index += 1) {
    await h.feed(70 + index * 0.2)
  }
  const status = h.rt.status()
  assert.equal(status.eta.available, true)
  assert.equal(status.eta.targetPct, 95)
  assert.ok(status.eta.etaMinutes > 0 && status.eta.etaMinutes <= 24 * 60, String(status.eta.etaMinutes))
  assert.ok(status.eta.rateMbPerHour > 0)
  await h.cleanup()
})

test('the warning toast carries a short ETA when the climb is sustained', async () => {
  const h = await harness({ autoRestart: false })
  await primeNormal(h.feed)
  for (let index = 1; index <= 24; index += 1) await h.feed(70 + index * 0.3)
  await h.feed(82)
  await h.feed(82)
  await h.feed(82)
  const notice = h.rt.notices.find((entry) => entry.code === 'pressure.warning')
  assert.ok(notice, 'warning notice exists')
  assert.ok(Number.isFinite(notice.params.etaMinutes), JSON.stringify(notice.params))
  assert.ok(notice.params.etaMinutes > 0 && notice.params.etaMinutes <= 120)
  await h.cleanup()
})

test('a program whose processes add up is announced once and its pid alert is suppressed', async () => {
  const series = [
    { groupMb: 1200, pidMb: 700 },
    { groupMb: 2200, pidMb: 1500 },
  ]
  let calls = 0
  const h = await harness({
    autoRestart: false,
    attribution: async () => {
      const entry = series[Math.min(calls, series.length - 1)]
      calls += 1
      return {
        ok: true,
        systemCommitUsed: 40 * GIB,
        dsh: { bytes: 2 * GIB, count: 3 },
        top: [{ pid: 7, parentPid: 1, name: 'chrome.exe', bytes: entry.pidMb * MIB, dsh: false }],
        groups: [
          {
            name: 'chrome.exe',
            count: 32,
            bytes: entry.groupMb * MIB,
            dsh: false,
            members: [{ pid: 7, bytes: entry.pidMb * MIB, dsh: false }],
          },
        ],
      }
    },
  })
  await h.tickAfter(1000)
  await settle()
  assert.equal(calls, 1)
  assert.equal(h.rt.groupAlerts.length, 0)

  await h.tickAfter(6 * 60 * 1000)
  await settle()
  assert.equal(calls, 2)
  assert.equal(h.rt.groupAlerts.length, 1)
  assert.equal(h.rt.groupAlerts[0].name, 'chrome.exe')
  assert.equal(h.rt.groupAlerts[0].growthBytes, 1000 * MIB)
  assert.equal(h.rt.notices.filter((notice) => notice.code === 'attribution.group-growing').length, 1)
  assert.equal(h.rt.residentAlerts.length, 0, 'the pid alert for the same program is suppressed')
  const status = h.rt.status()
  assert.equal(status.groupWatch.tracked, 1)
  assert.equal(status.groupWatch.alerts.length, 1)
  assert.equal(status.groupWatch.alerts[0].count, 32)
  await h.cleanup()
})

test('the program growth watch defaults on and clears its state when turned off', async () => {
  const h = await harness({ autoRestart: false })
  assert.equal(h.rt.groupWatchEnabled(), true)
  h.rawConfig.groupWatch = false
  h.rt.onConfigUpdate(['groupWatch'])
  assert.equal(h.rt.groupWatchEnabled(), false)
  const status = h.rt.status()
  assert.equal(status.groupWatch.enabled, false)
  assert.equal(status.groupWatch.alerts.length, 0)
  assert.equal(status.config.groupWatch, false)
  assert.ok(h.rt.notices.some((notice) => notice.code === 'settings.groupWatch' && notice.params.enabled === false))
  await h.cleanup()
})

test('graded remediation forces GC, waits, and skips the restart when commit recovers', async () => {
  const h = await harness({
    gradedRemediation: true,
    forceGc: async () => ({ ok: true, reclaimedBytes: 0 }),
    preRestart: { capture: async () => ({ ok: true, directory: 'pre-restart/stub' }), list: () => [] },
  })
  const kinds = []
  const original = h.rt.noteEvent.bind(h.rt)
  h.rt.noteEvent = (kind, extra) => {
    kinds.push(kind)
    return original(kind, extra)
  }
  await driveToCritical(h.feed)
  assert.equal(h.rt.machine.state, 'critical')
  assert.ok(kinds.includes('graded.gc'), 'the gentle chain forces GC first')
  assert.ok(kinds.includes('graded.cache-cleanup'), 'known caches are cleared')
  assert.ok(kinds.includes('graded.waiting'), 'the chain waits before deciding')

  // Commit recovers below the warning threshold before the settle timer fires.
  await h.feed(70)
  const settleTimer = h.timeoutRecords.find((record) => record.ms === GENTLE_SETTLE_MS)
  assert.ok(settleTimer, 'a settle timer is scheduled for two sample periods')
  settleTimer.fn()
  await settle()
  await settle()

  assert.equal(h.rt.gentleAction.resolved, true)
  assert.equal(h.rt.gentleAction.recovered, true)
  assert.equal(h.rt.gentleAction.escalated, false)
  assert.ok(kinds.includes('graded.recovered'), 'recovery is recorded, not a restart')
  assert.equal(h.handoff.calls.length, 0, 'no restart handoff when commit recovered')

  const stats = h.rt.actionStats.status()
  assert.equal(stats.count, 1)
  assert.equal(stats.records[0].escalated, false)
  await h.cleanup()
})
