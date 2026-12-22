import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { feedback } from '../favorites.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'favorites-'))
  t.after(() => rmSync(root, {recursive:true, force:true}))
  let handle
  feedback({config:{root}, middlewares:{use(path, handler) {
    assert.equal(path, '/__favorites')
    handle = handler
  }}})
  async function request(body) {
    const req = Object.assign(body === undefined ? [] : [body], {
      method:body === undefined ? 'GET' : 'PUT', headers:{'content-type':'application/json'}
    })
    const res = {
      status:200, setHeader() {},
      writeHead(status) { this.status = status; return this },
      end(data) { this.data = data && JSON.parse(data) }
    }
    await handle(req, res)
    return {status:res.status, data:res.data}
  }
  const mark = (id, marked) => request(JSON.stringify({id, marked}))
  return {request, mark, file:join(root, '.iterate/favorites.json')}
}

test('concurrent tabs change only their own IDs and retries are idempotent', async t => {
  const {request, mark, file} = fixture(t)
  assert.deepEqual(await request(), {status:200, data:[]})
  await Promise.all([mark(1, true), mark(2, true)])
  assert.deepEqual((await request()).data.sort(), [1, 2])
  assert.deepEqual((await mark(1, true)).data.sort(), [1, 2])
  assert.deepEqual(await mark(1, false), {status:200, data:[2]})
  assert.deepEqual(await mark(1, false), {status:200, data:[2]})
  assert.deepEqual(JSON.parse(readFileSync(file)), [2])
})

test('bad edits and stale whole-list writes cannot replace favorites', async t => {
  const {request, mark} = fixture(t)
  await mark(1, true)
  for (const body of ['{', 'null', '[2]', '{}', '{"id":1,"marked":"false"}']) {
    assert.equal((await request(body)).status, 400)
  }
  for (const id of [0, -1, 1.2, '1', 2 ** 53]) assert.equal((await mark(id, true)).status, 400)
  assert.deepEqual((await request()).data, [1])
})

test('invalid saved data fails reads and edits without being overwritten', async t => {
  const {request, mark, file} = fixture(t)
  await mark(1, true)
  for (const data of ['[', '{}', '[1,"2"]', '[0]']) {
    writeFileSync(file, data)
    assert.equal((await request()).status, 500)
    assert.equal((await mark(2, true)).status, 500)
    assert.equal(readFileSync(file, 'utf8'), data)
  }
})
