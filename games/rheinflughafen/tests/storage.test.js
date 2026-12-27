import test from 'node:test'
import assert from 'node:assert/strict'
import { storage } from '../src/storage.js'

test('recover from broken save, preserve backup and never overwrite legacy', () => {
  const values = new Map([['legacy', '{"old":4}']])
  const adapter = { getItem: k => values.get(k), setItem: (k,v) => values.set(k,v) }
  const slots = storage('game', 'legacy', old => ({ n:old.old }), s => Number.isFinite(s.n), () => adapter)
  assert.equal(slots.load().state.n, 4)
  assert.ok(slots.save({ n: 5 }))
  assert.ok(slots.save({ n: 6 }))
  assert.ok(slots.save({ n: 6 }))
  assert.equal(slots.backup().n, 5)
  values.set('game','{')
  assert.equal(slots.load().state.n, 5)
  assert.ok(slots.save({ n: 7 }))
  assert.equal(slots.backup().n, 5)
  assert.ok(!slots.save({ n: NaN }))
  assert.equal(slots.load().state.n, 7)
  assert.equal(values.get('legacy'), '{"old":4}')
})

test('blocked storage never crashes the game', () => {
  const slots = storage('game', 'legacy', v => v, () => true, () => { throw Error('blocked') })
  assert.equal(slots.load().state, null)
  assert.equal(slots.save({}), false)
})
