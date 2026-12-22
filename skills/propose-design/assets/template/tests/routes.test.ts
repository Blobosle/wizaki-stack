import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveView} from '../src/routes.ts'
const all = [{id:1,round:1},{id:4,round:2},{id:7,round:2}]
test('latest round and permanent links',()=>{
  const favorites = new Set<number>()
  assert.equal(resolveView(all,favorites,'/').current?.id,4)
  assert.equal(resolveView(all,favorites,'/1').current?.id,1)
  assert.equal(resolveView(all,favorites,'/7').current?.id,7)
  assert.equal(resolveView([],favorites,'/').current,undefined)
})
test('marked positions span rounds',()=>{
  assert.equal(resolveView(all,new Set([7,1]),'/marked/2').current?.id,7)
  assert.equal(resolveView(all,new Set([1]),'/marked/2').current?.id,1)
  assert.equal(resolveView(all,new Set([1,4]),'/marked/3').current?.id,4)
  assert.equal(resolveView(all,new Set<number>(),'/marked/1').current,undefined)
})
test('marked navigation reuses the favorites set without copying it',t=>{
  const favorites = new Set([7,1])
  const iterate = t.mock.method(favorites, Symbol.iterator)
  assert.equal(resolveView(all,favorites,'/marked/1').current?.id,1)
  assert.equal(resolveView(all,favorites,'/marked/1',7).current?.id,7)
  assert.equal(iterate.mock.callCount(),0)
})
