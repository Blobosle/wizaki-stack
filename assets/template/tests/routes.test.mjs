import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveView} from '../src/routes.mjs'
const all = [{id:1,round:1},{id:4,round:2},{id:7,round:2}]
test('latest round and permanent links',()=>{
  assert.equal(resolveView(all,[], '/').current.id,4)
  assert.equal(resolveView(all,[], '/1').current.id,1)
  assert.equal(resolveView(all,[], '/7').current.id,7)
  assert.equal(resolveView([],[], '/').current,undefined)
})
test('marked positions span rounds',()=>{
  assert.equal(resolveView(all,[7,1],'/marked/2').current.id,7)
  assert.equal(resolveView(all,[1],'/marked/2').current.id,1)
  assert.equal(resolveView(all,[1,4],'/marked/3').current.id,4)
  assert.equal(resolveView(all,[],'/marked/1').current,undefined)
})
