import test from 'node:test'
import assert from 'node:assert/strict'
import {shortcut, focusSection} from '../src/shortcuts.mjs'

function chord(code, overrides = {}) {
  return {code, altKey:true, shiftKey:true, composedPath:()=>[], ...overrides}
}

test('recognizes only unclaimed shell shortcuts',()=>{
  assert.equal(shortcut(chord('ArrowLeft')), 'previous')
  assert.equal(shortcut(chord('ArrowRight')), 'next')
  assert.equal(shortcut(chord('KeyH',{key:'Ó'})), 'hide')
  assert.equal(shortcut(chord('KeyG')), undefined)
  for (const flag of [{metaKey:true},{ctrlKey:true},{shiftKey:false},{altKey:false},
    {isComposing:true},{defaultPrevented:true}]) {
    assert.equal(shortcut(chord('ArrowLeft',flag)), undefined)
  }
})

test('leaves editing shortcuts alone across frame and shadow boundaries',()=>{
  const fields = ['input','select','textarea'].map(tag=>({
    matches:selector=>selector.split(/,\s*/).includes(tag)
  }))
  for (const field of [...fields,{isContentEditable:true}]) {
    for (const code of ['ArrowLeft','ArrowRight','KeyH']) {
      assert.equal(shortcut(chord(code,{composedPath:()=>[{},field,{}]})), undefined)
    }
  }
})

test('waits for the redesigned section and respects focus already in the frame',()=>{
  const calls = []
  let section
  const body = {}
  const doc = {body, activeElement:body, querySelector:()=>section}
  assert.equal(focusSection(doc), false)
  section = {focus:options=>calls.push(options), scrollIntoView:()=>calls.push('scroll')}
  doc.activeElement = {}
  assert.equal(focusSection(doc), true)
  assert.deepEqual(calls, [])
  doc.activeElement = body
  assert.equal(focusSection(doc), true)
  assert.deepEqual(calls, [{preventScroll:true},'scroll'])
})
