import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRendererSampler } from '../lib/renderer-sampler.js'
import { makeTempDir } from './helpers.js'

const MIB = 1024 * 1024

test('reported samples surface per plugin and persist into the renderer partition', async () => {
  const dir = await makeTempDir()
  try {
    let clock = 1_000
    const sampler = createRendererSampler({ dir: dir.dir, now: () => clock, intervalMs: 0 })
    const result = sampler.report({
      samples: [
        { name: 'editor', usedBytes: 40 * MIB },
        { name: 'terminal', usedBytes: 10 * MIB },
        { name: '', usedBytes: 5 * MIB },
      ],
    })
    assert.equal(result.ok, true)
    assert.equal(result.count, 2)

    const status = sampler.status(clock)
    assert.equal(status.available, true)
    assert.equal(status.source, 'client-reported')
    assert.deepEqual(status.plugins.map((entry) => entry.name), ['editor', 'terminal'])
    assert.equal(status.plugins[0].estimated, false)

    await sampler.flush(clock)
    const stored = JSON.parse(await readFile(sampler.file, 'utf8'))
    assert.equal(stored.renderer.source, 'client-reported')
    assert.equal(stored.renderer.samples.length, 2)
  } finally {
    await dir.cleanup()
  }
})

test('an unload/reload delta is recorded as an explicit estimate', async () => {
  const dir = await makeTempDir()
  try {
    const sampler = createRendererSampler({ dir: dir.dir, now: () => 2_000, intervalMs: 0 })
    const estimate = sampler.estimate({ name: 'heavy', beforeBytes: 80 * MIB, afterBytes: 30 * MIB })
    assert.equal(estimate.ok, true)
    assert.equal(estimate.estimate.estimated, true)
    assert.equal(estimate.estimate.estimatedBytes, 50 * MIB)
    const status = sampler.status(2_000)
    const heavy = status.plugins.find((entry) => entry.name === 'heavy')
    assert.equal(heavy.estimated, true)
    assert.equal(heavy.source, 'unload-reload-delta')
  } finally {
    await dir.cleanup()
  }
})

test('invalid bodies are rejected without throwing', () => {
  const sampler = createRendererSampler({ dir: '/tmp/never-written', now: () => 0 })
  assert.equal(sampler.report(null).accepted, false)
  assert.equal(sampler.report({ samples: [{ name: 'x' }] }).reason, 'no-valid-samples')
  assert.equal(sampler.estimate({ name: 'y' }).reason, 'invalid-estimate')
})

test('the newest reading per plugin wins in status', () => {
  let clock = 1_000
  const sampler = createRendererSampler({ dir: '/tmp/never-written', now: () => clock, intervalMs: 0 })
  sampler.report({ name: 'p', usedBytes: 10 * MIB })
  clock = 5_000
  sampler.report({ name: 'p', usedBytes: 25 * MIB })
  const status = sampler.status(clock)
  assert.equal(status.plugins.length, 1)
  assert.equal(status.plugins[0].usedBytes, 25 * MIB)
  assert.equal(status.plugins[0].at, 5_000)
})
