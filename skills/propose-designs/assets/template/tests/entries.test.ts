import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { entries } from '../entries.ts'

function fixture(t:TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'entries-'))
  t.after(() => rmSync(root, {recursive:true, force:true}))
  writeFileSync(join(root, 'index.html'), '<title>Shell</title>')
  function add(folder:string, meta:Record<string,unknown> | null = {}, html = true) {
    const dir = join(root, 'iterations', folder)
    mkdirSync(dir, {recursive:true})
    if (html) writeFileSync(join(dir, 'index.html'), '<button>Design</button>')
    if (meta) writeFileSync(join(dir, 'metadata.json'), JSON.stringify({
      name:'Design', round:1, parent:null, ...meta
    }))
  }
  return {root, add}
}

test('discover the shell and only complete iteration pairs', t => {
  const {root, add} = fixture(t)
  assert.deepEqual(entries(root), ['index.html'])
  add('001', {}, false)
  assert.throws(() => entries(root), /001.*index\.html/)
  add('001')
  add('002', null)
  assert.throws(() => entries(root), /002.*metadata\.json/)
  add('002', {round:2, parent:1})
  assert.deepEqual(entries(root), ['index.html', 'iterations/001/index.html', 'iterations/002/index.html'])
})

test('permanent IDs are positive, padded, safe and unique', t => {
  const {root, add} = fixture(t)
  add('001')
  add('0001')
  assert.throws(() => entries(root), /duplicate/i)
  for (const dir of ['000', '1', 'abc', '1e3', '9007199254740992']) {
    const other = fixture(t)
    other.add(dir)
    assert.throws(() => entries(other.root), /ID/)
  }
})

test('invalid metadata points to the offending design', t => {
  const {root, add} = fixture(t)
  for (const meta of [{name:' '}, {name:2}, {round:0}, {round:1.5}, {parent:'1'}, {parent:0}]) {
    add('002', meta)
    assert.throws(() => entries(root), /002.*metadata\.json/)
  }
  writeFileSync(join(root, 'iterations/002/metadata.json'), '{')
  assert.throws(() => entries(root), /002.*metadata\.json/)
})

test('verify rejects HTTP 200 serving the shell in place of a design', async t => {
  const {root, add} = fixture(t)
  add('001')
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html')
    res.end('<title>Shell</title><!-- entry: index.html -->')
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.close() })
  const script = fileURLToPath(new URL('../verify.ts', import.meta.url))
  const address = server.address()
  assert(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port
  await assert.rejects(promisify(execFile)(process.execPath, [script, base], {cwd:root}),
    {stderr:/001.*index\.html/})
})
