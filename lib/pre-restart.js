import { mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
  PLUGIN_NAME,
  PRE_RESTART_DIR,
  PRE_RESTART_LIMIT,
  PRE_RESTART_TREE_WINDOW_MS,
} from './constants.js'
import { safeErrorMessage, writeTextAtomic } from './util.js'

const SNAPSHOT_FILE = 'process-tree.json'
const BUNDLE_FILE = 'diagnostics.json'

function stamp(at) {
  const date = new Date(at)
  const pad = (value, size = 2) => String(value).padStart(size, '0')
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}` +
    `-${pad(date.getMilliseconds(), 3)}`
  )
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/**
 * Builds the "last 30 seconds of attribution" process-tree snapshot from data
 * the watchdog already keeps in memory. It never launches a probe: a restart
 * is imminent, so doing new work here would be exactly the wrong tradeoff.
 */
export function processTreeSnapshot({ attribution = null, attributionHistory = [], at = Date.now(), windowMs = PRE_RESTART_TREE_WINDOW_MS } = {}) {
  const cutoff = at - windowMs
  const points = (Array.isArray(attributionHistory) ? attributionHistory : [])
    .filter((point) => point !== null && typeof point === 'object' && finite(point.at) !== null && point.at >= cutoff)
    .map((point) => ({ at: point.at, attribution: point.attribution ?? null }))
  if (attribution !== null && typeof attribution === 'object') {
    points.push({ at: finite(attribution.at) ?? at, attribution })
  }
  const latest = attribution !== null && typeof attribution === 'object' ? attribution : points.at(-1)?.attribution ?? null
  return {
    version: 1,
    at,
    windowMs,
    available: latest !== null && latest?.ok === true,
    reason: latest === null ? 'not-sampled-yet' : latest?.ok === true ? null : (latest?.error ?? 'attribution-unavailable'),
    systemCommitUsed: latest?.systemCommitUsed ?? null,
    dshBytes: latest?.dshBytes ?? null,
    dshCount: latest?.dshCount ?? null,
    sharePct: latest?.sharePct ?? null,
    top: Array.isArray(latest?.top) ? latest.top.slice(0, 10) : [],
    groups: Array.isArray(latest?.groups) ? latest.groups.slice(0, 10) : [],
    samples: points,
  }
}

/**
 * Captures a complete diagnostic package before the first phase of a restart
 * handoff. Every failure is swallowed and returned as `{ ok: false, error }`:
 * the caller must never let a disk problem block the restart itself.
 */
export function createPreRestart({ dir, now = Date.now, buildBundle = async () => null, keep = PRE_RESTART_LIMIT }) {
  const root = join(dir, PRE_RESTART_DIR)

  async function capture({ context = {}, at = now(), tree = null } = {}) {
    const startedAt = at
    const name = stamp(at)
    const target = join(root, name)
    try {
      await mkdir(target, { recursive: true })
      const [bundle, snapshot] = await Promise.all([
        Promise.resolve(buildBundle()).catch((error) => ({ ok: false, error: safeErrorMessage(error) })),
        Promise.resolve(tree ?? processTreeSnapshot({ at })),
      ])
      const manifest = {
        version: 1,
        plugin: PLUGIN_NAME,
        at: startedAt,
        directory: name,
        context: context ?? {},
        bundle: bundle && bundle.ok === true
          ? { ok: true, filename: bundle.filename, bytes: bundle.bytes, counts: bundle.counts ?? null }
          : { ok: false, error: bundle?.error ?? 'bundle unavailable' },
        files: [BUNDLE_FILE, SNAPSHOT_FILE],
        processTree: { available: snapshot?.available === true, samples: Array.isArray(snapshot?.samples) ? snapshot.samples.length : 0 },
        finishedAt: now(),
      }
      await writeTextAtomic(join(target, BUNDLE_FILE), typeof bundle?.body === 'string' ? bundle.body : `${JSON.stringify({ ok: false, error: 'bundle unavailable' }, null, 2)}\n`)
      await writeTextAtomic(join(target, SNAPSHOT_FILE), `${JSON.stringify(snapshot, null, 2)}\n`)
      await writeTextAtomic(join(target, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
      await prune()
      return { ok: true, at: startedAt, directory: name, path: target, manifest }
    } catch (error) {
      return { ok: false, at: startedAt, directory: name, path: target, error: safeErrorMessage(error) }
    }
  }

  async function prune() {
    try {
      const entries = await readdir(root, { withFileTypes: true })
      const dirs = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
      const limit = Math.max(1, Math.round(keep))
      for (const name of dirs.slice(0, Math.max(0, dirs.length - limit))) {
        await rm(join(root, name), { recursive: true, force: true }).catch(() => {})
      }
    } catch {
      // A listing failure must not fail the capture that just succeeded.
    }
  }

  async function list({ limit = PRE_RESTART_LIMIT } = {}) {
    const count = Math.max(0, Math.min(PRE_RESTART_LIMIT, Math.round(limit)))
    try {
      const entries = await readdir(root, { withFileTypes: true })
      const dirs = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
        .reverse()
        .slice(0, count)
      const items = []
      for (const name of dirs) {
        let manifest = null
        try {
          manifest = JSON.parse(await readFile(join(root, name, 'manifest.json'), 'utf8'))
        } catch {
          manifest = null
        }
        items.push({
          id: name,
          at: manifest?.at ?? null,
          ok: manifest?.bundle?.ok === true,
          bundleFile: BUNDLE_FILE,
          processTreeFile: SNAPSHOT_FILE,
          files: Array.isArray(manifest?.files) ? manifest.files : [BUNDLE_FILE, SNAPSHOT_FILE],
          bytes: manifest?.bundle?.bytes ?? null,
        })
      }
      return { ok: true, path: root, items }
    } catch (error) {
      return { ok: false, path: root, items: [], error: safeErrorMessage(error) }
    }
  }

  function filePath(id, file) {
    // Only flat, known file names inside a timestamp directory are reachable.
    if (typeof id !== 'string' || !/^\d{8}-\d{6}-\d{3}$/.test(id)) return null
    if (file !== BUNDLE_FILE && file !== SNAPSHOT_FILE && file !== 'manifest.json') return null
    return join(root, id, file)
  }

  async function read(id, file) {
    const path = filePath(id, file)
    if (path === null) return { ok: false, error: 'invalid-request' }
    try {
      return { ok: true, filename: `${basename(id)}-${file}`, bytes: await readFile(path) }
    } catch (error) {
      return { ok: false, error: safeErrorMessage(error) }
    }
  }

  return { root, capture, list, filePath, read }
}
