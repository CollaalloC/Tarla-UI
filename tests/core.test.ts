import test from 'node:test'
import assert from 'node:assert/strict'
import { checkHello, segment } from '../src/core.ts'
import { demoWorkspace } from '../src/demo.ts'

test('check protocol, client version and resource path', () => {
  const { hello } = demoWorkspace()
  checkHello(hello)
  assert.throws(() => checkHello({ ...hello, protocol_generation: 3 }))
  assert.throws(() => checkHello({ ...hello, min_app_version: '0.2.1' }))
  assert.equal(segment('a/b?c'), 'a%2Fb%3Fc')
  assert.throws(() => segment('..'))
})

test('a local demo cannot write to another session, retries do not duplicate turns', async () => {
  const demo = demoWorkspace()
  await demo.send('new', 'Hello', '1')
  await demo.send('new', 'Hello', '1')
  assert.equal((await demo.history('new')).length, 2)
  assert.deepEqual(await demoWorkspace().history('new'), [])
  const before = await demo.read()
  await demo.resolve(before.actions[0], 'approved')
  const after = await demo.read()
  assert.equal(after.actions.length, 0)
  assert.equal(after.memories[0].version, before.memories[0].version + 1)
})
