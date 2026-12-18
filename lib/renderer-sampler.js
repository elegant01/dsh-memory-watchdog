import { join } from 'node:path'
import {
  PLUGIN_FILE,
  RENDERER_PLUGIN_NAME_MAX,
  RENDERER_SAMPLER_INTERVAL_MS,
  RENDERER_SAMPLE_LIMIT,
} from './constants.js'
import { capText, readJsonFile, safeErrorMessage, writeJsonAtomic } from './util.js'

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function normalizeName(value) {
  if (typeof value !== 'string') return null
  const name = value.trim()
  if (name.length === 0) return null
  return capText(name, RENDERER_PLUGIN_NAME_MAX)
}

/**
 * Host-side aggregation of client-reported per-plugin heap samples. The
 * renderer cannot stop the world for a V8 sampling profiler, so this is a
 * coarse usage figure with an explicit `source: 'client-reported'`; when a
 * plugin cannot report directly, an unload/reload delta can be attached as an
 * `estimated` figure. The host never claims this is a full attribution.
 */
export function createRendererSampler({ dir, now = Date.now, intervalMs = RENDERER_SAMPLER_INTERVAL_MS, limit = RENDERER_SAMPLE_LIMIT }) {
  const file = join(dir, PLUGIN_FILE)
  const readings = []
  const estimates = []
  let lastPersistAt = 0
  let lastError = null
  let writeQueue = Promise.resolve()

  function load(saved = null) {
    if (saved !== null && typeof saved === 'object' && Array.isArray(saved.samples)) {
      readings.push(...saved.samples.slice(-limit).filter((entry) => entry !== null && typeof entry === 'object'))
    }
    if (saved !== null && typeof saved === 'object' && Array.isArray(saved.estimates)) {
      estimates.push(...saved.estimates.slice(-limit).filter((entry) => entry !== null && typeof entry === 'object'))
    }
  }

  function report(input, at = now()) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, accepted: false, reason: 'invalid-body' }
    }
    const entries = Array.isArray(input.samples) ? input.samples : [input]
    const accepted = []
    for (const raw of entries) {
      if (raw === null || typeof raw !== 'object') continue
      const name = normalizeName(raw.name ?? raw.plugin)
      const usedBytes = finite(raw.usedBytes ?? raw.heapUsed)
      if (name === null || usedBytes === null || usedBytes < 0) continue
      const sample = {
        at: finite(raw.at) ?? at,
        name,
        usedBytes: Math.round(usedBytes),
        heapTotal: finite(raw.heapTotal) ?? null,
        source: 'client-reported',
        estimated: false,
      }
      readings.push(sample)
      accepted.push(sample)
    }
    if (accepted.length === 0) {
      return { ok: false, accepted: false, reason: 'no-valid-samples' }
    }
    if (readings.length > limit) readings.splice(0, readings.length - limit)
    schedulePersist(at, true)
    return { ok: true, accepted: true, count: accepted.length }
  }

  function estimate(input, at = now()) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, accepted: false, reason: 'invalid-body' }
    }
    const name = normalizeName(input.name ?? input.plugin)
    const before = finite(input.beforeBytes ?? input.bytesBefore)
    const after = finite(input.afterBytes ?? input.bytesAfter)
    if (name === null || before === null || after === null) {
      return { ok: false, accepted: false, reason: 'invalid-estimate' }
    }
    const entry = {
      at: finite(input.at) ?? at,
      name,
      beforeBytes: Math.round(before),
      afterBytes: Math.round(after),
      estimatedBytes: Math.max(0, Math.round(before - after)),
      source: 'unload-reload-delta',
      estimated: true,
    }
    estimates.push(entry)
    if (estimates.length > limit) estimates.splice(0, estimates.length - limit)
    schedulePersist(at, true)
    return { ok: true, accepted: true, estimate: entry }
  }

  function schedulePersist(at, force = false) {
    if (!force && lastPersistAt !== 0 && at - lastPersistAt < intervalMs) return
    lastPersistAt = at
    const payload = {
      renderer: {
        version: 1,
        source: 'client-reported',
        updatedAt: at,
        samples: readings.slice(-limit),
        estimates: estimates.slice(-limit),
      },
    }
    writeQueue = writeQueue
      .then(async () => {
        let existing = {}
        const loaded = await readJsonFile(file)
        if (loaded.ok && loaded.value !== null && typeof loaded.value === 'object') existing = loaded.value
        await writeJsonAtomic(file, { ...existing, ...payload })
      })
      .catch((error) => {
        lastError = safeErrorMessage(error)
      })
  }

  function flush(at = now()) {
    schedulePersist(at, true)
    return writeQueue
  }

  function status(at = now()) {
    const known = readings.filter((entry) => finite(entry.usedBytes) !== null)
    const byPlugin = new Map()
    for (const entry of known) {
      const existing = byPlugin.get(entry.name)
      if (existing === undefined || entry.at >= existing.at) byPlugin.set(entry.name, entry)
    }
    const plugins = [...byPlugin.values()]
      .sort((left, right) => right.usedBytes - left.usedBytes)
      .map((entry) => ({
        name: entry.name,
        usedBytes: entry.usedBytes,
        heapTotal: entry.heapTotal,
        at: entry.at,
        ageMs: Math.max(0, at - entry.at),
        source: entry.source,
        estimated: false,
      }))
    const latestEstimates = new Map()
    for (const entry of estimates) latestEstimates.set(entry.name, entry)
    for (const entry of latestEstimates.values()) {
      const existing = plugins.find((item) => item.name === entry.name)
      if (existing === undefined) {
        plugins.push({
          name: entry.name,
          usedBytes: entry.estimatedBytes,
          at: entry.at,
          ageMs: Math.max(0, at - entry.at),
          source: entry.source,
          estimated: true,
        })
      }
    }
    return {
      available: known.length > 0 || estimates.length > 0,
      reason: known.length === 0 && estimates.length === 0 ? 'not-reported' : null,
      source: 'client-reported',
      updatedAt: known.length > 0 ? known[known.length - 1].at : estimates.at(-1)?.at ?? null,
      samples: known.length,
      estimates: estimates.length,
      plugins,
      lastError,
    }
  }

  return { file, load, report, estimate, flush, status }
}
