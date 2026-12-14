import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import * as plugin from '../index.js'

test('Install one packaged skill and load its real instructions and relative resources', async () => {
  let provider
  plugin.apply({ skills: { registerProvider(factory) { provider = factory({}) } } })
  const [candidate, ...more] = await provider.list({})
  assert.equal(more.length, 0)
  assert.equal(candidate.name, 'tsinghua-student-ppt')
  assert.equal(candidate.source, 'bundled')
  assert.ok(candidate.invocation.modelInvocable && candidate.invocation.userInvocable)
  assert.equal(await provider.get({ ...candidate, locator: 'file:///other' }), undefined)
  const def = await provider.get(candidate, {})
  assert.ok(def.content.startsWith('# 清华学生答辩'))
  assert.ok(readFileSync(candidate.path, 'utf8').replace(/\r\n/g, '\n').includes(def.content))
  const root = def.resourceBase.path
  for (const [, resource] of def.content.matchAll(/\]\((references\/[^)]+)\)/g)) {
    assert.ok(existsSync(join(root, resource)), resource)
  }
  const json = f => JSON.parse(readFileSync(join(root, 'references', f), 'utf8'))
  const cards = Object.keys(json('library/designs.json'))
  const rules = json('library/locks.json').pages
  assert.equal(cards.length, 40)
  assert.deepEqual(Object.keys(rules).sort(), cards.sort())
  assert.equal(Object.keys(json('palettes.json')).length, 5)
})
