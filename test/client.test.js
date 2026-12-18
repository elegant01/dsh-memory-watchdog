import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const clientPath = fileURLToPath(new URL('../lib/client/index.js', import.meta.url))
const clientSource = readFileSync(clientPath, 'utf8')

function loadClient(options = {}) {
  let definition = null
  const status = options.status ?? { ok: true }
  let hookStates = null
  let hookIndex = 0
  const react = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props: { ...(props ?? {}), children } }),
    useState: (initial) => {
      const picked = Array.isArray(hookStates) && hookIndex < hookStates.length ? hookStates[hookIndex] : initial
      hookIndex += 1
      return [typeof picked === 'function' ? picked() : picked, () => {}]
    },
    useEffect: (fn) => {
      try {
        const cleanup = fn();
        if (typeof cleanup === 'function') cleanup();
      } catch {}
    },
    useRef: (initial) => ({ current: initial }),
  }
  react.setHooks = (states) => {
    hookStates = states
    hookIndex = 0
  }
  const fetchCalls = []
  const sandbox = {
    document: {
      addEventListener() {},
      removeEventListener() {},
      getElementById: () => null,
      createElement: () => ({ id: "", textContent: "" }),
      head: { appendChild() {} },
    },
    window: {
      __ModuleLoader__: {
        load(value) {
          definition = value
        },
      },
    },
    fetch: async (url, opts) => {
      fetchCalls.push({ url, options: opts })
      return {
        ok: true,
        status: 200,
        json: async () => (String(url).endsWith('.events') ? { ok: true, items: [] } : status),
        text: async () => JSON.stringify(status),
      }
    },
    setInterval: () => ({ unref() {} }),
    clearInterval: () => {},
    setTimeout: (fn) => {
      const timer = { unref() {} }
      void timer
      return { unref() {}, cancel: fn }
    },
    clearTimeout: () => {},
    console,
    Date,
    Symbol,
    JSON,
    Object,
    Math,
    Number,
    Array,
    String,
    Error,
    RegExp,
    Promise,
    Set,
    Map,
  }
  vm.runInNewContext(clientSource, sandbox, { filename: clientPath })
  assert.ok(definition, 'the bundle must register itself with __ModuleLoader__')
  const exports = definition.factory((id) => {
    if (id === 'react') return react
    throw new Error(`unexpected require(${id})`)
  })
  return { definition, exports, react, fetchCalls }
}

async function flush() {
  for (let index = 0; index < 10; index += 1) await new Promise((resolve) => setImmediate(resolve))
}

// The settings section wraps the guard card: renderer(ownerProps) returns a
// GuardSettingsSection element whose tree carries the GuardCard element. Warm it
// up (mount effect fetches status), then return the GuardCard render callable.
async function openGuardCard(io, status) {
  const section = io.registrations.find((entry) => entry.definition.name === 'settings.section')
  const t = io.ctx.locale.bind('settings.memory-watchdog')
  const page = section.renderer({ t })
  const tree = page.type(page.props)
  const cardElement = tree.props.children.find(
    (child) => child && typeof child.type === 'function' && child.type.name === 'GuardCard',
  )
  assert.ok(cardElement, 'the settings section must render the guard card')
  const props = { ...cardElement.props, t }
  cardElement.type(props)
  await flush()
  return { element: cardElement, props }
}

function fakeContext(options = {}) {
  const locales = []
  const injections = []
  const serviceInjections = []
  const registrations = []
  const dictionaries = new Map()
  function lookup(namespace, key, params) {
    const dictionaries = locales.find((entry) => entry.namespace === namespace)?.dictionaries
    const dict = dictionaries?.zh
    // Mirrors the host: flat dictionaries keyed by the full dotted string, no path traversal.
    const value = dict && Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : undefined
    if (typeof value !== 'string') return key
    return value.replace(/\{(\w+)\}/g, (match, name) =>
      params && Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
    )
  }
  const ctx = {
    effect(fn) {
      fn()
    },
    inject(names, callback) {
      serviceInjections.push(names)
      callback({
        effect(fn) {
          fn()
        },
        ...(options.services ?? {}),
      })
    },
    locale: {
      register(namespace, dictionariesForNamespace) {
        dictionaries.set(namespace, dictionariesForNamespace)
        locales.push({ namespace, dictionaries: dictionariesForNamespace })
      },
      bind(namespace) {
        return (key, params) => lookup(namespace, key, params)
      },
      getSnapshot() {
        return { revision: 1 }
      },
      subscribe() {
        return () => {}
      },
    },
    slots: {
      inject(name, register) {
        injections.push(name)
        register()
      },
      register(definition, renderer) {
        registrations.push({ definition, renderer })
        return () => {}
      },
    },
  }
  return { ctx, locales, injections, serviceInjections, registrations }
}

test('the client bundle loads without touching the network', () => {
  const { definition, exports, fetchCalls } = loadClient()
  assert.equal(definition.id, 'dsh-memory-watchdog')
  assert.equal(exports.name, 'dsh-memory-watchdog-client')
  assert.deepEqual(Array.from(exports.inject), ['slots', 'locale'])
  assert.equal(typeof exports.apply, 'function')
  assert.equal(fetchCalls.length, 0)
})

test('apply registers locale copy and both UI slots', () => {
  const { exports } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)

  assert.deepEqual(io.locales.map((entry) => entry.namespace), ['settings.memory-watchdog'])
  const { zh, en } = io.locales[0].dictionaries
  for (const dictionary of [zh, en]) {
    assert.equal(typeof dictionary.title, 'string')
    assert.equal(typeof dictionary.enabledOff, 'string')
    assert.equal(typeof dictionary.disclosureQuit, 'string')
    for (const key of ['disclosure1', 'disclosure2', 'disclosure3', 'disclosure4', 'disclosure5']) {
      assert.equal(typeof dictionary[key], 'string')
    }
    assert.ok(dictionary['toast.settings.autoRestart.on'])
    assert.ok(dictionary['toast.settings.autoRestart.off'])
    assert.equal(typeof dictionary['state.normal'], 'string')
    assert.equal(typeof dictionary['action.observing'], 'string')
    assert.equal(typeof dictionary['actionDetail.waiting'], 'string')
    for (const [key, value] of Object.entries(dictionary)) {
      assert.equal(typeof value, 'string', `locale entry ${key} must be a flat string`)
    }
  }
  assert.match(en.enabledOff, /off/)
  assert.match(zh.enabledOff, /已关闭/)
  assert.deepEqual(io.injections, [
    'settings.section',
    'shell.overlay',
    'conversation.session.panel.activity.icon',
    'conversation.session.panel.activity.item.content',
  ])
  assert.deepEqual(io.serviceInjections.map((names) => Array.from(names)), [['sessionPanelActivities']])
  assert.equal(io.registrations.length, 4)

  const [section, overlay] = io.registrations
  assert.equal(section.definition.name, 'settings.section')
  assert.equal(section.definition.id, 'dsh-memory-watchdog')
  assert.equal(section.definition.locale, 'settings.memory-watchdog')
  assert.equal(typeof section.definition.inject, 'function')
  const injected = section.definition.inject()
  assert.equal(typeof injected.t, 'function')

  assert.equal(overlay.definition.name, 'shell.overlay')
  assert.equal(overlay.definition.id, 'dsh-memory-watchdog.overlay')
  assert.equal(overlay.definition.locale, 'settings.memory-watchdog')
})

test('dotted locale keys resolve through the flat host dictionary', () => {
  const { exports } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)
  const t = io.ctx.locale.bind('settings.memory-watchdog')

  assert.equal(t('state.normal'), '正常')
  assert.equal(t('action.waiting'), '等待空闲')
  assert.equal(t('actionDetail.waiting'), '检测到任务正在运行，确认空闲后才会重启。')
  assert.equal(t('toast.settings.autoRestart.on'), '自动重启已开启。')
  assert.equal(t('toast.action.canceled.recovered', { reason: 'x' }), '内存压力恢复，已取消待执行重启。')
})

test('the settings section renders the intro and the guard card', () => {
  const { exports } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)
  const { renderer, definition } = io.registrations[0]
  const t = io.ctx.locale.bind(definition.locale)

  const page = renderer({})
  assert.equal(typeof page.type, 'function')
  assert.equal(typeof page.props.t, 'function')

  const tree = page.type(page.props)
  assert.equal(tree.type, 'div')
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /DSH 内存守护/)
  assert.match(text, /提交内存监控、泄漏嫌疑评分/)

  // GuardCard wrapper hides its own title; the settings section provides the header.
  const cardElement = tree.props.children.find(
    (child) => child && typeof child.type === 'function' && child.type.name === 'GuardCard',
  )
  assert.ok(cardElement, 'the settings section must render the guard card')
  assert.equal(cardElement.props.hideTitle, true)
  const cardTree = cardElement.type(cardElement.props)
  const cardText = JSON.stringify(cardTree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(cardText, /正在读取状态/)
  const disclosureElement = cardTree.props.children.find(
    (child) => child && typeof child.type === 'function' && child.type.name === 'Disclosure',
  )
  assert.ok(disclosureElement, 'the permanent disclosure must render even before status loads')
  const disclosureTree = disclosureElement.type({ ...disclosureElement.props, t })
  const disclosureText = JSON.stringify(disclosureTree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(disclosureText, /开启前请确认/)
  assert.match(disclosureText, /未发送的草稿/)
  assert.match(disclosureText, /原生退出确认框/)
  assert.match(disclosureText, /外部软件/)
  assert.match(disclosureText, /30 分钟内最多重启一次/)
  assert.match(disclosureText, /只有 DSH 进程树占到提交内存的 20%/)
  assert.match(disclosureText, /崩溃续接默认关闭/)
  assert.doesNotMatch(cardText, /"DSH 内存守护"/, 'the card must not repeat its own title inside the settings tab')
})

test('the overlay slot renders the guard pill overlay', () => {
  const { exports } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)
  const { renderer } = io.registrations[1]

  const element = renderer({ view: 'page' })
  assert.equal(typeof element.type, 'function')
  assert.equal(element.type.name, 'GuardOverlay')

  const tree = element.type(element.props)
  assert.equal(typeof tree.type, 'function')
  assert.equal(tree.type.name, 'ToastStack')
})

test('each overlay toast carries its own close button', async () => {
  const { exports, react } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)
  const t = io.ctx.locale.bind('settings.memory-watchdog')
  const { renderer } = io.registrations[1]
  const overlay = renderer({ view: 'page' })
  const wrapper = overlay.type(overlay.props)
  const ToastStack = wrapper.type

  react.setHooks([
    [{ key: '1-1-pressure.critical', text: '提交内存进入危险区间：95.0%。', severity: 'critical' }],
    0,
  ])
  const tree = ToastStack({ t })
  const row = tree.props.children.flat(Infinity)[0]
  assert.equal(row.props.style.pointerEvents, 'auto')
  const button = row.props.children.find((child) => child && child.type === 'button')
  assert.ok(button, 'every toast must have its own close button')
  assert.equal(button.props.type, 'button')
  assert.equal(button.props['aria-label'], '关闭')
  assert.equal(button.props.title, '关闭')
  assert.deepEqual(button.props.children, ['×'])
  assert.equal(typeof button.props.onClick, 'function')
  button.props.onClick()
})

test('the pill is clickable and opens the summary popover', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { renderer } = io.registrations[1]
  const element = renderer({ view: 'page' })
  const props = { ...element.props, t: io.ctx.locale.bind('settings.memory-watchdog') }
  element.type(props)
  await flush()

  react.setHooks([0, false, false])
  const closed = element.type(props)
  const pill = closed.props.children.find((child) => child && child.props && child.props.role === 'button')
  assert.ok(pill, 'the pill must be a button when status is available')
  assert.equal(pill.props['aria-expanded'], false)
  assert.equal(pill.props.style.pointerEvents, 'auto')
  assert.equal(pill.props.style.cursor, 'pointer')
  assert.equal(typeof pill.props.onClick, 'function')
  assert.match(JSON.stringify(pill), /约 12m 0s后到危险线/)
  assert.equal(closed.props.children.find((child) => child && child.type && child.type.name === 'SummaryPopover'), undefined)

  react.setHooks([0, true, true])
  const open = element.type(props)
  const popover = open.props.children.find((child) => child && typeof child.type === 'function' && child.type.name === 'SummaryPopover')
  assert.ok(popover, 'clicking the pill opens the summary popover')
  const tree = popover.type(popover.props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /自动重启能力/)
  assert.match(text, /作业对象/)
  assert.match(text, /活动检测/)
  assert.match(text, /空闲/)
  assert.match(text, /自动重启：已关闭（默认）/)
  assert.match(text, /DSH 进程树 6 个进程/)
  assert.match(text, /已通过：DSH 是当前主要占用者/)
  assert.match(text, /DeepSeek Harness\.exe/)
  assert.match(text, /采样延迟 2 次/)
  assert.match(text, /预计到危险线/)
  assert.match(text, /按当前增速约 12m 0s后到达危险线/)
  assert.match(text, /收起/)
  assert.match(String(tree.props.style.transition), /opacity 140ms/)
  assert.equal(tree.props.style.opacity, 0, 'the popover starts hidden and fades in')
  assert.equal(tree.props.style.transform, 'translateY(8px)')
})

test('the popover shows a loading state while a refresh is in flight', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { renderer } = io.registrations[1]
  const element = renderer({ view: 'page' })
  const props = { ...element.props, t: io.ctx.locale.bind('settings.memory-watchdog') }
  element.type(props)
  await flush()

  react.setHooks([0, true, true])
  const open = element.type(props)
  const popover = open.props.children.find((child) => child && typeof child.type === 'function' && child.type.name === 'SummaryPopover')
  assert.ok(popover)

  react.setHooks([true, true])
  const loading = popover.type(popover.props)
  assert.equal(loading.props['aria-busy'], true)
  assert.equal(loading.props.style.opacity, 1, 'the text must stay readable while refreshing')
  const bar = loading.props.children[0]
  assert.ok(bar && bar.props && bar.props.style, 'the sweep bar is the first child while refreshing')
  assert.equal(bar.props.style.position, 'absolute')
  assert.match(JSON.stringify(bar), /dsh-mg-sweep/)
  assert.equal(loading.props.style.transform, 'translateY(0)')
  const footer = loading.props.children.find(
    (child) => child && Array.isArray(child.props?.children) && child.props.children.some((row) => row && row.props && row.props.type === 'button')
  )
  const refreshButton = footer.props.children.find((row) => row && row.props && row.props.type === 'button')
  assert.equal(refreshButton.props.disabled, true)
  assert.deepEqual(refreshButton.props.children, ['刷新中…'])
})

test('the popover stays mounted through the exit transition', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { renderer } = io.registrations[1]
  const element = renderer({ view: 'page' })
  const props = { ...element.props, t: io.ctx.locale.bind('settings.memory-watchdog') }
  element.type(props)
  await flush()

  react.setHooks([0, false, true])
  const closing = element.type(props)
  const popover = closing.props.children.find((child) => child && typeof child.type === 'function' && child.type.name === 'SummaryPopover')
  assert.ok(popover, 'the popover must still be mounted while it fades out')
  assert.equal(popover.props.open, false)
  react.setHooks([false, false])
  const tree = popover.type(popover.props)
  assert.equal(tree.props.style.opacity, 0, 'the closing frame is transparent')
  assert.match(String(tree.props.style.transition), /opacity 140ms/)

  react.setHooks([0, false, false])
  const gone = element.type(props)
  assert.equal(
    gone.props.children.find((child) => child && typeof child.type === 'function' && child.type.name === 'SummaryPopover'),
    undefined,
    'once the exit delay passes the popover unmounts'
  )
})

function fullStatus() {
  return {
    ok: true,
    plugin: { name: 'dsh-memory-watchdog', version: '0.2.0', startedAt: 1, hostPid: 4242, hostRss: 128 * 1024 * 1024 },
    platform: { supported: true, platform: 'win32', arch: 'x64', reason: null },
    autoRestart: { enabled: false, capability: { state: 'unavailable', ok: false, reason: 'helper job missing', checkedAt: 1, hint: 'capability.hint.job' } },
    config: {
      autoRestart: false,
      resumeAfterCrash: true,
      thresholds: {
        warningPct: 80,
        criticalPct: 90,
        criticalAvailMb: 2048,
        confirmSamples: 3,
        cooldownMinutes: 30,
        restartGatePct: 20,
      },
    },
    pressure: {
      state: 'warning',
      stale: false,
      pct: 82.4,
      commitUsed: 40 * 1024 ** 3,
      commitLimit: 48 * 1024 ** 3,
      availableCommit: 8 * 1024 ** 3,
      physicalTotal: 32 * 1024 ** 3,
      physicalAvailable: 6 * 1024 ** 3,
      sampleAgeMs: 1200,
    },
    eta: {
      available: true,
      reason: null,
      etaMs: 12 * 60 * 1000,
      etaMinutes: 12,
      rateMbPerHour: 300,
      points: 80,
      spanMs: 300000,
      targetPct: 95,
    },
    groupWatch: {
      enabled: true,
      growMb: 512,
      windowMs: 300000,
      tracked: 1,
      alerts: [
        {
          name: 'chrome.exe',
          count: 32,
          dsh: false,
          bytes: 6 * 1024 ** 3,
          growthBytes: 1024 ** 3,
          spanMs: 300000,
          at: 9,
        },
      ],
    },
    action: { state: 'observing', cancelable: false },
    cooldown: { active: false, remainingMs: 0 },
    episode: { id: null, attempted: false, canceled: false },
    activity: { idle: true, reason: null },
    collector: { running: true, pid: 777, sampleAgeMs: 1200, staleBlips: 2, maxDeliveryLagMs: 42727 },
    gate: { allowed: true, code: 'gate.passed', gatePct: 20, sharePct: 41.2 },
    residents: {
      tracked: 2,
      growMb: 512,
      windowMs: 300000,
      alerts: [
        {
          pid: 10428,
          name: 'node.exe',
          dsh: false,
          bytes: 5 * 1024 ** 3,
          growthBytes: 1024 ** 3,
          spanMs: 6 * 60 * 1000,
          ageMin: 240,
          exePath: 'E:\\nodejs\\node.exe',
          at: 9,
        },
      ],
    },
    attribution: {
      ok: true,
      at: 2,
      ageMs: 1500,
      error: null,
      systemCommitUsed: 40 * 1024 ** 3,
      dshBytes: 16 * 1024 ** 3,
      dshCount: 6,
      sharePct: 41.2,
      top: [
        { pid: 4242, parentPid: 1, name: 'DeepSeek Harness.exe', bytes: 12 * 1024 ** 3, dsh: true },
        { pid: 999, parentPid: 1, name: 'chrome.exe', bytes: 4 * 1024 ** 3, dsh: false },
      ],
      // The card groups by program name, so the per-pid list alone would hide the
      // fact that six DSH processes together hold more than any single one.
      groups: [
        {
          name: 'DeepSeek Harness.exe',
          count: 6,
          bytes: 16 * 1024 ** 3,
          dsh: true,
          dshBytes: 16 * 1024 ** 3,
          members: [
            { pid: 4242, bytes: 12 * 1024 ** 3, dsh: true },
            { pid: 4243, bytes: 4 * 1024 ** 3, dsh: true },
          ],
        },
        { name: 'chrome.exe', count: 3, bytes: 4 * 1024 ** 3, dsh: false, dshBytes: 0, members: [{ pid: 999, bytes: 4 * 1024 ** 3, dsh: false }] },
      ],
    },
    system: {
      ok: true,
      commitUsed: 40 * 1024 ** 3,
      commitLimit: 48 * 1024 ** 3,
      physicalTotal: 32 * 1024 ** 3,
      physicalAvailable: 6 * 1024 ** 3,
      pagefiles: [{ path: 'D:\\pagefile.sys', currentMb: 10000, exists: true, systemVolume: false }],
      advice: [{ code: 'pagefile.ok', severity: 'ok', suggestionMb: null, pagefileMb: 10000, headroomMb: 16384 }],
    },
    crashes: {
      ok: true,
      days: 7,
      crashCount: 2,
      eventCount: 5,
      items: [
        { at: 3, code: 'crash.renderer-oom', severity: 'critical', detail: 'Error: Desktop renderer exited: oom at C:/Users/someone/app.js', sources: ['renderer'] },
        { at: 4, code: 'system.resource-exhaustion', severity: 'warn', detail: 'node.exe used most of the commit charge', sources: ['windows-event'] },
      ],
    },
    unattributed: {
      available: true,
      commitUsed: 44 * 1024 ** 3,
      processBytes: 26 * 1024 ** 3,
      processPct: 59.1,
      remainderBytes: 18 * 1024 ** 3,
      remainderPct: 40.9,
      kernelPagedBytes: 9 * 1024 ** 3,
      kernelNonpagedBytes: 2 * 1024 ** 3,
      kernelTotalBytes: 11 * 1024 ** 3,
      systemCacheBytes: 2 * 1024 ** 3,
      accessible: 80,
      processCount: 100,
      slackBytes: 2 * 1024 ** 3,
      verdict: 'kernel',
    },
    report: { available: true, reason: null, source: 'minidump', dumps: 1, crashes: 2 },
    history: [
      { kind: 'pressure-critical', at: 5, pressure: { pct: 91.5 } },
      { kind: 'restart-failed', at: 6, pressure: { pct: 90.1 } },
    ],
    resume: {
      enabled: true,
      scanning: false,
      lastScanAt: 7,
      lastScan: { ok: true, resumed: 1, candidates: 2, deferred: [] },
      ledger: [{ sessionId: 'session-abcdef123456', attempts: 1, lastTurn: 4, lastCause: 'child', at: 7 }],
      maxAttempts: 2,
      windowMs: 12 * 60 * 60 * 1000,
    },
    health: {
      score: 78,
      grade: 'fair',
      penalties: [
        { key: 'pressure', penalty: 7.2, weight: 30, value: 82.4, detail: null },
        { key: 'crashes', penalty: 5, weight: 15, value: 2, detail: null },
      ],
      components: [
        { key: 'pressure', weight: 30, penalty: 7.2, available: true, value: 82.4, detail: null },
        { key: 'growth', weight: 20, penalty: 0, available: false, value: null, detail: 'not-enough-data' },
        { key: 'crashes', weight: 15, penalty: 5, available: true, value: 2, detail: null },
        { key: 'plugins', weight: 15, penalty: 0, available: false, value: null, detail: 'disabled' },
        { key: 'loop', weight: 10, penalty: 0, available: true, value: 12, detail: null },
        { key: 'renderer', weight: 10, penalty: 0, available: true, value: 512 * 1024 * 1024, detail: null },
      ],
      weights: { pressure: 30, growth: 20, crashes: 15, plugins: 15, loop: 10, renderer: 10 },
    },
    advice: {
      items: [
        {
          key: 'pressure-warning',
          code: null,
          severity: 'warn',
          kind: 'advice',
          source: 'pressure',
          why: 'pressure',
          how: 'restart-disabled',
          text: 'pressure-warning',
          value: { pct: 82.4, criticalPct: 90 },
        },
        {
          key: 'pagefile-ok',
          code: 'pagefile.ok',
          severity: 'ok',
          kind: 'advice',
          source: 'pagefile',
          why: 'pagefile.ok',
          how: 'pagefile',
          text: 'pagefile-ok',
          value: { suggestionMb: null, pagefileMb: 10000, headroomMb: 16384 },
        },
        {
          key: 'unattributed-memory',
          code: null,
          severity: 'warn',
          kind: 'advice',
          source: 'unattributed',
          why: 'unattributed',
          how: 'unattributed-check',
          text: 'unattributed-memory',
          value: { remainder: '18.00 GiB', remainderPct: 40.9, process: '26.00 GiB', paged: '9.00 GiB', nonpaged: '2.00 GiB', cache: '2.00 GiB', verdict: 'kernel' },
        },
      ],
      total: 3,
      truncated: false,
      actionCount: 0,
    },
    renderer: {
      available: true,
      usedBytes: 512 * 1024 * 1024,
      totalBytes: 1024 * 1024 * 1024,
      limitBytes: 2 * 1024 * 1024 * 1024,
      reportedAt: 10,
      ageMs: 1500,
      stale: false,
      reason: null,
    },
    minidumps: {
      available: true,
      reason: null,
      dir: 'C:\\Users\\someone\\AppData\\Local\\@deepseek-ai\\dsh-desktop\\Crashpad\\reports',
      checked: 1,
      total: 1,
      dumps: [
        {
          path: 'C:\\dumps\\a.dmp',
          bytes: 4 * 1024 * 1024,
          modifiedAt: 11,
          ageMs: 2000,
          exception: { threadId: 1, code: '0xc0000017', address: '0x0', label: 'STATUS_NO_MEMORY' },
          modules: { total: 42, top: [{ name: 'node.exe', size: 64 * 1024 * 1024 }], truncated: false },
          memory: { total: 3, entries: 3, committedBytes: 1024 ** 3, reservedBytes: 2 * 1024 ** 3, truncated: false },
        },
      ],
    },
    lastEvent: { kind: 'pressure-warning', at: 8 },
    lastRestart: null,
    lastError: { source: 'handoff', message: 'helper job missing' },
    notices: [],
  }
}

test('the zh and en dictionaries cover the same keys', () => {
  const { exports } = loadClient()
  const io = fakeContext()
  exports.apply(io.ctx)
  const { zh, en } = io.locales[0].dictionaries
  const zhKeys = Object.keys(zh).sort()
  const enKeys = Object.keys(en).sort()
  assert.deepEqual(zhKeys, enKeys)
  for (const key of [
    'attributionTitle',
    'gate.passed',
    'gate.share-below',
    'systemTitle',
    'advice.pagefile-none',
    'crashTitle',
    'crashCodes.crash.renderer-oom',
    'historyKinds.pressure-critical',
    'resumeTitle',
    'resumeLedgerItem',
    'capabilityHints.job',
    'copyDiagnostics',
    'exportEvents',
    'toast.settings.thresholds',
    'toast.settings.resume.on',
    'toast.action.skipped.external',
    'disclosure6',
    'disclosure7',
    'healthTitle',
    'healthComponentLabels.pressure',
    'healthGrade.fair',
    'adviceTitle',
    'adviceKinds.action',
    'adviceTexts.pressure-warning',
    'adviceHows.restart-disabled',
    'rendererTitle',
    'minidumpTitle',
    'minidumpUnavailable.no-dumps',
    'unattributedTitle',
    'unattributedVerdict.kernel',
    'reportDownload',
    'reportNone',
    'githubLabel',
    'adviceTexts.unattributed-memory',
    'adviceHows.unattributed-check',
  ]) {
    assert.ok(Object.prototype.hasOwnProperty.call(zh, key), `missing ${key}`)
    assert.equal(typeof zh[key], 'string')
  }
})

test('the guard card renders the attribution, pagefile, crash, history and resume sections', async () => {
  const { exports } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const section = io.registrations.find((entry) => entry.definition.name === 'settings.section')
  const sectionTree = section.renderer({ t: io.ctx.locale.bind('settings.memory-watchdog') }).type({ t: io.ctx.locale.bind('settings.memory-watchdog') })
  const sectionText = JSON.stringify(sectionTree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(sectionText, /https:\/\/github\.com\/elegant01\/dsh-memory-watchdog/)
  const { element, props } = await openGuardCard(io)
  const tree = element.type(props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /提交内存归因/)
  assert.match(text, /DeepSeek Harness\.exe/)
  assert.match(text, /增长盯梢（5 分钟窗口）/)
  assert.match(text, /node\.exe（PID 10428）在 6m 0s 里涨了 1\.00 GiB，现在 5\.00 GiB（已运行 4h 0m）/)
  assert.match(text, /重启 DSH 不会把它降下来/)
  assert.match(text, /可执行文件：E:.*nodejs.*node\.exe/)
  assert.match(text, /DSH 进程树 6 个进程/)
  assert.match(text, /已通过：DSH 是当前主要占用者/)
  assert.match(text, /虚拟内存配置（只读）/)
  assert.match(text, /pagefile\.sys/)
  assert.match(text, /无主内存（只读）/)
  assert.match(text, /进程合计 26\.0 GiB（59\.1%）；其余 18\.0 GiB（40\.9%）没有落到进程头上/)
  assert.match(text, /内核分页池 9\.00 GiB · 非分页池 2\.00 GiB · 系统缓存 2\.00 GiB/)
  assert.match(text, /内核池覆盖了剩余部分的大头/)
  assert.match(text, /下载事故报告（Markdown）/)
  assert.match(text, /提交里有 18\.00 GiB（40\.9%）没有落到进程头上/)
  assert.match(text, /分页文件与提交上限看起来正常/)
  assert.match(text, /健康评分/)
  assert.match(text, /主要扣分项/)
  assert.match(text, /构成（满分 100）/)
  assert.match(text, /建议清单/)
  assert.match(text, /只读建议/)
  assert.match(text, /提交内存已进入预警区间/)
  assert.match(text, /渲染进程堆/)
  assert.match(text, /崩溃转储（Crashpad）/)
  assert.match(text, /STATUS_NO_MEMORY/)
  assert.match(text, /模块 42 个/)
  assert.match(text, /本插件不会修改任何系统设置/)
  assert.match(text, /崩溃与内存事件（最近 7 天）/)
  assert.match(text, /渲染进程内存耗尽（OOM）/)
  assert.match(text, /Windows 报告虚拟内存耗尽/)
  assert.match(text, /最近事件/)
  assert.match(text, /进入危险/)
  assert.match(text, /重启失败/)
  assert.match(text, /崩溃后自动续接/)
  assert.match(text, /已开启：DSH 重启后会自动续接被中断的对话/)
  assert.match(text, /session-/)
  assert.match(text, /子代理中断/)
  assert.match(text, /复制诊断信息/)
  assert.match(text, /导出事件 JSON/)
  assert.match(text, /立即扫描/)
  assert.match(text, /作业对象/)
})

function findByType(node, name, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) {
    for (const child of node) findByType(child, name, out)
    return out
  }
  if (typeof node === 'object' && node.type) {
    if (typeof node.type === 'function' && node.type.name === name) out.push(node)
    findByType(node.props?.children, name, out)
  }
  return out
}

test('the snapshot button is disabled with a visible reason when the guard blocks it', async () => {
  const MIB = 1024 * 1024
  const status = fullStatus()
  status.plugins = {
    enabled: true,
    inspector: true,
    sampling: {
      enabled: true,
      minutes: 15,
      windowSeconds: 20,
      lastSampleAt: 1,
      nextSampleAt: 2,
      pressureDefers: 0,
      budgetDefers: 3,
      intervalBytes: 32768,
    },
    packages: [],
    totals: {},
    inventory: { count: 0 },
    radar: {},
    reloads: [],
    ledger: [],
  }
  status.snapshotGuard = {
    blocked: true,
    reason: 'headroom',
    heapUsed: 400 * MIB,
    needBytes: 4800 * MIB,
    availableCommit: 3000 * MIB,
    heapCapBytes: 768 * MIB,
    factor: 12,
    checkedAt: 1,
  }
  const { exports } = loadClient({ status })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)
  const tree = element.type(props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /堆快照已停用：当前堆 400 MiB/)
  assert.match(text, /预计需要 4\.69 GiB 提交/)
  assert.match(text, /可用只有 2\.93 GiB/)
  assert.match(text, /自动采样已跳过 3 次/)

  const buttons = []
  ;(function walk(node) {
    if (node === null || node === undefined) return
    if (Array.isArray(node)) {
      for (const child of node) walk(child)
      return
    }
    if (typeof node === 'object' && node.type) {
      if (node.type === 'button') buttons.push(node)
      walk(node.props?.children)
    }
  })(tree)
  const label = (button) => (Array.isArray(button.props.children) ? button.props.children.join('') : button.props.children)
  const snapshot = buttons.find((button) => label(button) === '堆快照')
  const sample = buttons.find((button) => label(button) === '采样一次')
  assert.ok(snapshot, 'the snapshot button is rendered')
  assert.equal(snapshot.props.disabled, true, 'the blocked snapshot must not be clickable')
  assert.ok(sample, 'the sample button is rendered')
  assert.equal(sample.props.disabled, false, 'manual sampling is not blocked by the snapshot guard')
})

test('the attribution list merges processes by program and expands to per-pid detail', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)

  const groups = findByType(element.type(props), 'AttributionGroups')
  assert.equal(groups.length, 1, 'the guard card renders one grouped attribution list')
  assert.equal(groups[0].props.expandable, true)

  const render = (openName) => {
    react.setHooks([openName])
    return JSON.stringify(groups[0].type(groups[0].props))
  }

  const closed = render(null)
  assert.match(closed, /提交内存占用最高的程序/)
  assert.match(closed, /DeepSeek Harness\.exe ×6/)
  assert.match(closed, /16\.0 GiB/)
  assert.match(closed, /展开 6 个进程/)
  assert.match(closed, /chrome\.exe ×3/)
  assert.match(closed, /只列出前 1 个/)
  assert.doesNotMatch(closed, /其中 DSH/, 'a group that is entirely DSH needs no second figure')
  assert.doesNotMatch(closed, /PID 4243/, 'collapsed rows must not leak the per-pid list')

  const open = render('DeepSeek Harness.exe')
  assert.match(open, /PID 4242/)
  assert.match(open, /12\.0 GiB/)
  assert.match(open, /PID 4243/)
  assert.match(open, /4\.00 GiB/)
  assert.match(open, /按进程名合并/)
})

test('the summary popover groups the same way but keeps the detail closed', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const element = io.registrations[1].renderer({ view: 'page' })
  const props = { ...element.props, t: io.ctx.locale.bind('settings.memory-watchdog') }
  element.type(props)
  await flush()
  react.setHooks([0, true, true])
  const popover = element.type(props).props.children.find((child) => child && child.type && child.type.name === 'SummaryPopover')
  assert.ok(popover, 'the pill must open the summary popover')

  const groups = findByType(popover.type(popover.props), 'AttributionGroups')
  assert.equal(groups.length, 1)
  assert.equal(groups[0].props.expandable, true, 'the popover carries the same per-pid actions as the card')
  assert.equal(groups[0].props.limit, 3)
  const text = JSON.stringify(groups[0].type(groups[0].props))
  assert.match(text, /DeepSeek Harness\.exe ×6/)
  assert.match(text, /展开 6 个进程/)
  assert.match(text, /按进程名合并/)
  assert.match(text, /结束按程序名整组执行/)
  assert.match(text, /DSH 自己的进程，不在这里结束/)
  assert.match(text, /"结束"/, 'the third-party program row carries the whole-program end button')
  assert.doesNotMatch(text, /PID 4243/, 'the popover still keeps per-pid detail collapsed until asked')
})

test('the card stays read-only: no button posts a restart or a config change', async () => {
  const { exports, fetchCalls } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)
  const paths = fetchCalls.map((call) => call.url)
  // The renderer heap report is the one outbound post the card makes on mount:
  // it sends a number the host cannot read for itself, and it changes nothing.
  assert.deepEqual(paths, ['/api/memory-watchdog.status', '/api/memory-watchdog.renderer'])
  for (const call of fetchCalls) {
    assert.doesNotMatch(call.url, /cancel|resume|plugins|restart|config|threshold/i)
  }
})

test('diagnostics summarize the status without crash bodies or long session ids', () => {
  const { exports } = loadClient()
  const text = exports.buildDiagnostics(fullStatus())
  assert.match(text, /dsh-memory-watchdog 0\.2\.0/)
  assert.match(text, /pressure: warning 82\.4%/)
  assert.match(text, /collectorLag: max=.*recoveredBlips=2/)
  assert.match(text, /thresholds: warning 80% critical 90%/)
  assert.match(text, /gate\.passed share=41\.2%/)
  // Diagnostics report the grouped view the card shows, so a bug report names the
  // program and how many processes it owns rather than one anonymous pid.
  assert.match(text, /DeepSeek Harness\.exe x6 16\.0 GiB/)
  assert.match(text, /health: 78 fair/)
  assert.match(text, /adviceItems: pressure-warning\(warn\/advice\), pagefile-ok\(ok\/advice\)/)
  assert.match(text, /rendererHeap: 512 MiB of limit 2\.00 GiB/)
  assert.match(text, /minidumps: STATUS_NO_MEMORY/)
  assert.match(text, /D:\\pagefile\.sys 9\.77 GiB/)
  assert.match(text, /advice: pagefile\.ok/)
  assert.match(text, /crashes: 2 dsh, 5 system events in 7 days/)
  assert.match(text, /resume: on/)
  assert.match(text, /session- x1/)
  assert.match(text, /lastError: handoff: helper job missing/)
  assert.doesNotMatch(text, /Users\/someone/)
  assert.doesNotMatch(text, /abcdef123456/)
  assert.equal(exports.buildDiagnostics(null), 'dsh-memory-watchdog: no status')
})

test('third-party pids get an end button while DSH pids never do', async () => {
  const { exports, react } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)

  const groups = findByType(element.type(props), 'AttributionGroups')
  const countOf = (text, needle) => text.split(needle).length - 1;
  const render = (openName, killState) => {
    react.setHooks(killState === undefined ? [openName] : [openName, killState])
    return JSON.stringify(groups[0].type(groups[0].props))
  }

  const dsh = render('DeepSeek Harness.exe')
  assert.match(dsh, /DSH 自己的进程，不在这里结束/)
  assert.equal(countOf(dsh, '"结束"'), 1, 'only the chrome program row, never the DSH program or its pids')

  const chrome = render('chrome.exe')
  assert.equal(countOf(chrome, '"结束"'), 2, 'the program row plus the expanded pid row')
  assert.match(chrome, /结束按程序名整组执行/)
  assert.match(chrome, /PID 999/)

  const confirm = render('chrome.exe', { key: 'gchrome.exe', phase: 'confirm' })
  assert.match(confirm, /结束 chrome\.exe 的全部 3 个进程？/)
  assert.match(confirm, /全部结束/)
})

test('the Session panel activity reports one expandable pressure row', async () => {
  let activity = null
  const io = fakeContext({
    services: {
      sessionPanelActivities: {
        register(definition) {
          activity = definition
          return () => {}
        },
      },
    },
  })
  const { exports } = loadClient({
    status: {
      ok: true,
      pressure: { state: 'warning', pct: 84.2, availableCommit: 6 * 1024 ** 3 },
      eta: { available: true, etaMinutes: 23 },
      attribution: { groups: [{ name: 'chrome.exe', bytes: 4 * 1024 ** 3, count: 3 }] },
      advice: { total: 2, items: [{ text: '结束闲置的 Chrome 窗口' }] },
    },
  })
  exports.apply(io.ctx)
  assert.ok(activity, 'the activity must register through sessionPanelActivities')
  assert.equal(activity.id, 'dsh-memory-watchdog')
  assert.equal(activity.uncounted, true)
  assert.equal(typeof activity.title(), 'string')

  const snapshot = activity.observe()
  const itemsBefore = snapshot.getSnapshot()
  assert.equal(itemsBefore.length, 0)
  const unsubscribe = snapshot.subscribe(() => {})
  await flush()
  const items = snapshot.getSnapshot()
  unsubscribe()
  assert.equal(items.length, 1)
  assert.equal(items[0].id, 'pressure')
  assert.equal(items[0].status, 'running')
  assert.equal(items[0].time, null)
  assert.equal(items[0].action.kind, 'expand')
  assert.match(items[0].text, /84\.2%/)
  assert.match(items[0].text, /约 23 分钟后到危险线/)
  assert.equal(snapshot.getSnapshot(), items, 'the snapshot keeps one identity until the status changes')
})

test('critical pressure asks for attention and normal pressure stays inactive', async () => {
  const render = async (pressure) => {
    let activity = null
    const io = fakeContext({
      services: {
        sessionPanelActivities: {
          register(definition) {
            activity = definition
            return () => {}
          },
        },
      },
    })
    const { exports } = loadClient({ status: { ok: true, pressure, eta: { available: false } } })
    exports.apply(io.ctx)
    const snapshot = activity.observe()
    const unsubscribe = snapshot.subscribe(() => {})
    await flush()
    const items = snapshot.getSnapshot()
    unsubscribe()
    return items[0]
  }
  const critical = await render({ state: 'critical', pct: 93.1, availableCommit: 2 * 1024 ** 3 })
  assert.equal(critical.status, 'attention')
  assert.match(critical.text, /内存危险/)
  const normal = await render({ state: 'normal', pct: 61.5, availableCommit: 22 * 1024 ** 3 })
  assert.equal(normal.status, 'inactive')
  assert.match(normal.text, /内存 61\.5%/)
})

test('the panel glyph and drawer slots render only for the pressure item', async () => {
  const { exports } = loadClient({
    status: {
      ok: true,
      pressure: { state: 'warning', pct: 82, availableCommit: 8 * 1024 ** 3 },
      attribution: { groups: [{ name: 'chrome.exe', bytes: 4 * 1024 ** 3, count: 3 }] },
      advice: { total: 1, items: [{ text: '结束闲置的 Chrome 窗口' }] },
    },
  })
  const io = fakeContext()
  exports.apply(io.ctx)
  const icon = io.registrations.find((entry) => entry.definition.name === 'conversation.session.panel.activity.icon')
  const content = io.registrations.find((entry) => entry.definition.name === 'conversation.session.panel.activity.item.content')
  assert.ok(icon && content)
  assert.equal(icon.definition.key, 'dsh-memory-watchdog')
  assert.equal(content.definition.key, 'dsh-memory-watchdog')
  assert.equal(content.renderer({ itemId: 'other' }), null)

  const iconElement = icon.renderer({})
  assert.equal(typeof iconElement.type, 'function')
  const drawerElement = content.renderer({ itemId: 'pressure' })
  assert.equal(typeof drawerElement.type, 'function')
  drawerElement.type({ ...drawerElement.props, t: io.ctx.locale.bind('settings.memory-watchdog') })
  await flush()
  const drawer = drawerElement.type({ ...drawerElement.props, t: io.ctx.locale.bind('settings.memory-watchdog') })
  const text = JSON.stringify(drawer, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /提交内存归因/)
  assert.match(text, /chrome\.exe/)
  assert.match(text, /3 个进程/)
  assert.match(text, /首要建议：结束闲置的 Chrome 窗口/)
})

test('the legacy General Settings row is gone from the registrations', async () => {
  const { exports } = loadClient({
    status: {
      ok: true,
      pressure: { state: 'normal', pct: 61.5, availableCommit: 22 * 1024 ** 3 },
      autoRestart: { enabled: true },
      resume: { enabled: false },
    },
  })
  const io = fakeContext()
  exports.apply(io.ctx)
  // The full settings section replaced the legacy settings.general.item row;
  // keep the negative assertion so nobody reintroduces a second entry point.
  assert.equal(io.registrations.find((entry) => entry.definition.name === 'settings.general.item'), undefined)
  assert.equal(io.registrations.find((entry) => entry.definition.name === 'settings.section').definition.id, 'dsh-memory-watchdog')
})

test('the card tells the reader when the host-native auto-resume owns resuming', async () => {
  const status = {
    ...fullStatus(),
    resume: { enabled: false, scanning: false, lastScanAt: null, lastScan: null, ledger: [], hostAutoResume: true },
  }
  const { exports } = loadClient({ status })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)
  const tree = element.type(props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /宿主已启用原生会话恢复/)
  assert.match(text, /不会重复注入/)
})

test('the P0–P4 panels render forecast, suspects, packages, actions and renderer samples', async () => {
  const MIB = 1024 * 1024
  const now = Date.now()
  const status = {
    ...fullStatus(),
    projection: { available: true, reason: null, minutesToCritical: 37, slopePctPerHour: 5, latestPct: 75, targetPct: 90 },
    leakSuspects: {
      available: true,
      items: [
        { key: 'alpha', name: 'Alpha', score: 72, dominantSignal: 'retention', evidence: { retentionRatio: 0.9, attributedExternalMbPerHour: 12, loopP99Ms: 120 } },
      ],
    },
    preRestart: {
      available: true,
      packages: [{ id: '20240101-000000-000', at: now - 1000, files: ['diagnostics.json', 'process-tree.json'] }],
    },
    autoActions: {
      available: true,
      count: 3,
      escalations: 1,
      averageDropPct: 8.5,
      records: [{ at: now - 2000, type: 'gentle-gc', dropPct: 12, escalated: false }],
    },
    rendererSamples: { available: true, plugins: [{ name: 'editor', usedBytes: 40 * MIB, source: 'client-reported', estimated: false }] },
    trend: {
      buckets: [
        { at: now - 2 * 3600 * 1000, avg: 60, n: 10, sum: 600 },
        { at: now - 1 * 3600 * 1000, avg: 70, n: 10, sum: 700 },
        { at: now - 30 * 60 * 1000, avg: 82, n: 10, sum: 820 },
      ],
      daily: [],
    },
  }
  const { exports } = loadClient({ status })
  const io = fakeContext()
  exports.apply(io.ctx)
  const { element, props } = await openGuardCard(io)
  const tree = element.type(props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.match(text, /预计约 37 分钟后进入危险线/)
  assert.match(text, /Alpha/)
  assert.match(text, /72/)
  assert.match(text, /20240101-000000-000|diagnostics\.json/)
  assert.match(text, /gentle|温和|GC/i)
  assert.match(text, /editor/)
  assert.match(text, /client-reported|上报/)
})

test('P0 tab layout hides other tabs and settings entry opens the watchdog bundle', async () => {
  const { exports } = loadClient({ status: fullStatus() })
  const io = fakeContext()
  io.ctx.reflect = { get: (name) => (name === 'pluginNavigation' ? { openBundle: (pkg) => { (io.ctx.__opened ||= []).push(pkg) } } : undefined) }
  exports.apply(io.ctx)

  const { element, props } = await openGuardCard(io)
  const tree = element.type(props)
  const text = JSON.stringify(tree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  for (const label of ['概览', '内存', '诊断', '洞察']) assert.match(text, new RegExp(label))
  assert.match(text, /"aria-selected":true/)
  assert.equal((text.match(/"hidden":true/g) || []).length > 0, true)

  // The settings section header keeps the GitHub link; the legacy "open panel" row is gone.
  const section = io.registrations.find((entry) => entry.definition.name === 'settings.section')
  const t = io.ctx.locale.bind('settings.memory-watchdog')
  const page = section.renderer({ t })
  const sectionTree = page.type(page.props)
  const flat = JSON.stringify(sectionTree, (key, value) => (typeof value === 'function' ? String(value.name) : value))
  assert.doesNotMatch(flat, /打开内存守护面板/, 'the legacy settings.general.item entry must stay retired')
  assert.match(flat, /https:\/\/github\.com\/elegant01\/dsh-memory-watchdog/)
  assert.equal(typeof io.ctx.reflect.get('pluginNavigation').openBundle, 'function')
})
