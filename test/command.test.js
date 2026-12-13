import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMemoryCommandText, MEMORY_COMMAND_DESCRIPTION, MEMORY_COMMAND_NAME } from '../lib/command.js'

const GIB = 1024 ** 3

test('the /memory command name and description are stable', () => {
  assert.equal(MEMORY_COMMAND_NAME, 'memory')
  assert.match(MEMORY_COMMAND_DESCRIPTION, /Memory Guard/)
})

test('a missing status still answers with a usable line', () => {
  assert.match(buildMemoryCommandText(null), /not available yet/)
  assert.match(buildMemoryCommandText({ ok: false }), /not available yet/)
})

test('a sampled status reports pressure, ETA, top programs and the first advice', () => {
  const text = buildMemoryCommandText({
    ok: true,
    pressure: {
      state: 'warning',
      pct: 82.45,
      commitUsed: 40 * GIB,
      commitLimit: 48 * GIB,
    },
    eta: { available: true, etaMinutes: 23.4 },
    attribution: {
      groups: [
        { name: 'chrome.exe', bytes: 4 * GIB, count: 3 },
        { name: 'DeepSeek Harness.exe', bytes: 2 * GIB, count: 1 },
      ],
    },
    advice: { total: 3, items: [{ text: 'End idle Chrome windows' }] },
  })
  const lines = text.split('\n')
  assert.match(lines[0], /82\.5% used/)
  assert.match(lines[0], /8\.0 GiB available/)
  assert.match(lines[0], /warning/)
  assert.match(lines[1], /about 23 min to the critical line/)
  assert.match(lines[2], /chrome\.exe 4\.0 GiB \(3 procs\)/)
  assert.match(lines[2], /DeepSeek Harness\.exe 2\.0 GiB/)
  assert.match(lines[3], /Advice: 3 item\(s\); top: End idle Chrome windows/)
})

test('a status without a fresh sample degrades honestly', () => {
  const text = buildMemoryCommandText({ ok: true, pressure: { state: 'unknown' } })
  assert.match(text, /no fresh sample yet/)
  assert.doesNotMatch(text, /ETA:/)
  assert.doesNotMatch(text, /Top programs:/)
})
