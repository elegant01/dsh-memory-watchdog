import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { createPreRestart, processTreeSnapshot } from '../lib/pre-restart.js'
import { makeTempDir } from './helpers.js'

function bundle() {
  return Promise.resolve({ ok: true, filename: 'diagnostics.json', bytes: 42, body: '{"summary":"ok"}\n', counts: { events: 3 } })
}

test('capture writes a complete package and lists it back', async () => {
  const dir = await makeTempDir()
  try {
    let clock = 1_700_000_000_000
    const pre = createPreRestart({ dir: dir.dir, now: () => clock, buildBundle: bundle })
    const tree = { available: true, samples: [{ at: clock - 1000 }, { at: clock - 500 }] }
    const result = await pre.capture({ context: { trigger: 'automatic-restart' }, tree })
    assert.equal(result.ok, true)
    const files = await readdir(result.path)
    assert.deepEqual(files.sort(), ['diagnostics.json', 'manifest.json', 'process-tree.json'])

    const listed = await pre.list({})
    assert.equal(listed.ok, true)
    assert.equal(listed.items.length, 1)
    assert.equal(listed.items[0].ok, true)
    assert.deepEqual(listed.items[0].files.sort(), ['diagnostics.json', 'process-tree.json'])

    const file = await pre.read(result.directory, 'diagnostics.json')
    assert.equal(file.ok, true)
    assert.equal(file.bytes.toString('utf8'), '{"summary":"ok"}\n')
  } finally {
    await dir.cleanup()
  }
})

test('a bundle failure is recorded in the manifest but the snapshot still lands', async () => {
  const dir = await makeTempDir()
  try {
    const pre = createPreRestart({
      dir: dir.dir,
      now: () => 1_700_000_000_000,
      buildBundle: () => Promise.reject(new Error('probe unavailable')),
      keep: 5,
    })
    const result = await pre.capture({ tree: { available: false, samples: [] } })
    assert.equal(result.ok, true)
    assert.equal(result.manifest.bundle.ok, false)
    const manifest = JSON.parse(await readFile(`${result.path}/manifest.json`, 'utf8'))
    assert.equal(manifest.bundle.ok, false)
    assert.match(manifest.bundle.error, /probe unavailable/)
  } finally {
    await dir.cleanup()
  }
})

test('the file reader refuses unknown ids and unknown files', async () => {
  const dir = await makeTempDir()
  try {
    const pre = createPreRestart({ dir: dir.dir, now: () => 1_700_000_000_000, buildBundle: bundle })
    assert.equal(pre.filePath('../etc', 'diagnostics.json'), null)
    assert.equal(pre.filePath('20240101-000000-000', 'secrets.txt'), null)
    const bad = await pre.read('nope', 'diagnostics.json')
    assert.equal(bad.ok, false)
    assert.equal(bad.error, 'invalid-request')
  } finally {
    await dir.cleanup()
  }
})

test('pruning keeps only the newest packages', async () => {
  const dir = await makeTempDir()
  try {
    let clock = 1_700_000_000_000
    const pre = createPreRestart({ dir: dir.dir, now: () => clock, buildBundle: bundle, keep: 2 })
    for (let index = 0; index < 3; index += 1) {
      await pre.capture({ tree: { available: false, samples: [] } })
      clock += 1_000
    }
    const listed = await pre.list({})
    assert.equal(listed.items.length, 2)
  } finally {
    await dir.cleanup()
  }
})

test('the process-tree snapshot keeps the recent attribution window', () => {
  const at = 1_700_000_000_000
  const snapshot = processTreeSnapshot({
    attributionHistory: [
      { at: at - 40_000, attribution: { ok: true } },
      { at: at - 5_000, attribution: { ok: true, systemCommitUsed: 111 } },
    ],
    attribution: { ok: true, at: at - 1_000, systemCommitUsed: 222, top: [{ name: 'a' }], groups: [] },
    at,
    windowMs: 30_000,
  })
  assert.equal(snapshot.available, true)
  assert.equal(snapshot.systemCommitUsed, 222)
  // The 40s-old point is outside the 30s window, the 5s-old one is kept.
  assert.ok(snapshot.samples.every((point) => point.at >= at - 30_000))
  assert.equal(snapshot.samples.length >= 1, true)
})

test('an unavailable attribution is reported, not fabricated', () => {
  const snapshot = processTreeSnapshot({ attribution: null, attributionHistory: [], at: 1_700_000_000_000 })
  assert.equal(snapshot.available, false)
  assert.equal(snapshot.reason, 'not-sampled-yet')
  assert.deepEqual(snapshot.samples, [])
})
