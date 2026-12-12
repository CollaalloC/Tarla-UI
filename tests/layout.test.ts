import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, move, parseLayout, project } from '../src/layout.ts'

test('desktop order becomes mobile tabs, first tab is the start view', () => {
  const next = { ...initial, navigation: move(initial.navigation, 2, 0) }
  const layout = parseLayout(JSON.stringify(next))
  assert.equal(project(layout, true).view, 'actions')
  assert.deepEqual(project(layout, true).rail, ['runs', 'memories'])
  assert.equal(initial.navigation[0], 'chat')
})

test('mobile override round trips independently and resize keeps the opened view', () => {
  const next = { ...initial, mobileNavigation: move(initial.navigation, 3, 0), rail: [] }
  const layout = parseLayout(JSON.stringify(next))
  assert.equal(project(layout, true).view, 'memories')
  assert.equal(project(layout, false).view, 'chat')
  assert.equal(project(layout, false, 'actions').view, 'actions')
  assert.deepEqual(project(layout, true).rail, [])
  assert.equal(move(initial.navigation, 0, -1), initial.navigation)
})

test('reject unknown panels, missing capabilities, executable fields and out-of-range styles', () => {
  for (const invalid of [
    { version: 2 }, { url: 'https://example.com' }, { token: 'secret' },
    { navigation: ['runs'] }, { rail: ['runs', 'runs'] }, { rail: ['iframe'] },
    { compact: 0 }, { width: 2000 }, { fontSize: 12 }, { theme: 'red' },
    { mobileNavigation: ['chat','chat','runs','actions'] }, { accent: 'url(x)' },
  ]) assert.throws(() => parseLayout(JSON.stringify({ ...initial, ...invalid })))
  assert.throws(() => parseLayout('!'))
  assert.throws(() => parseLayout(' '.repeat(16385)))
})
