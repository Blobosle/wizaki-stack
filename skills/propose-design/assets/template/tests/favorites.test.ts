import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { feedback } from '../favorites.ts'

async function fixture(t:TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'favorites-'))
  const server = await createServer({
    root, configFile:false, server:{host:'127.0.0.1', port:0},
    optimizeDeps:{noDiscovery:true},
    plugins:[{name:'iteration-feedback', configureServer:feedback}]
  })
  t.after(async () => {
    await server.close()
    rmSync(root, {recursive:true, force:true})
  })
  await server.listen()
  const base = server.resolvedUrls?.local[0]
  assert(base)

  async function request(body?:string) {
    const response = await fetch(base+'__favorites', body === undefined ? undefined : {
      method:'PUT', headers:{'Content-Type':'application/json'}, body
    })
    if (!response.ok) return {status:response.status}
    const data:unknown = await response.json()
    assert(Array.isArray(data))
    return {status:response.status, data}
  }
  const mark = (id:number|string, marked:boolean) => request(JSON.stringify({id, marked}))
  return {request, mark, file:join(root, '.iterate/favorites.json')}
}

test('concurrent tabs change only their own IDs and retries are idempotent', async t => {
  const {request, mark, file} = await fixture(t)
  assert.deepEqual(await request(), {status:200, data:[]})
  await Promise.all([mark(1, true), mark(2, true)])
  assert.deepEqual((await request()).data?.sort(), [1, 2])
  assert.deepEqual((await mark(1, true)).data?.sort(), [1, 2])
  assert.deepEqual(await mark(1, false), {status:200, data:[2]})
  assert.deepEqual(await mark(1, false), {status:200, data:[2]})
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), [2])
})

test('bad edits and stale whole-list writes cannot replace favorites', async t => {
  const {request, mark} = await fixture(t)
  await mark(1, true)
  for (const body of ['{', 'null', '[2]', '{}', '{"id":1,"marked":"false"}']) {
    assert.equal((await request(body)).status, 400)
  }
  for (const id of [0, -1, 1.2, '1', 2 ** 53]) assert.equal((await mark(id, true)).status, 400)
  assert.deepEqual((await request()).data, [1])
})

test('invalid saved data fails reads and edits without being overwritten', async t => {
  const {request, mark, file} = await fixture(t)
  await mark(1, true)
  for (const data of ['[', '{}', '[1,"2"]', '[0]']) {
    writeFileSync(file, data)
    assert.equal((await request()).status, 500)
    assert.equal((await mark(2, true)).status, 500)
    assert.equal(readFileSync(file, 'utf8'), data)
  }
})
