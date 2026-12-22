import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'

const cwd = mkdtempSync(join(tmpdir(), 'iteration-test-'))
const initializer = join(import.meta.dirname, '../skills/propose-design/scripts/init.mts')
const fixtures = join(import.meta.dirname, 'fixtures')
const init = () => execFileSync(process.execPath, [initializer, cwd], {stdio:'pipe'})
init()
assert.throws(init)
assert(!existsSync(join(cwd,'iterations/001')))
const npm = (...args:string[]) => execFileSync('npm', args, {cwd,stdio:'inherit'})
const deps = process.env.TEST_MODULES
if (deps) symlinkSync(deps, join(cwd,'node_modules'))
else npm('ci')
npm('test')
npm('run','build')
cpSync(join(fixtures, '001/metadata.json'), join(cwd,'iterations/001/metadata.json'))
assert.throws(() => execFileSync('npm',['run','build'],{cwd,stdio:'pipe',encoding:'utf8'}),
  {stderr:/001.*index\.html/})
cpSync(fixtures, join(cwd,'iterations'), {recursive:true,filter:path=>!deps || !path.endsWith('/002')})
if (!deps) npm('install','--no-save','vue@3')
npm('run','build')
assert(existsSync(join(cwd,'dist/iterations/003/index.html')))
const local = createRequire(join(cwd,'package.json'))
const {createServer}:typeof import('vite') = await import(local.resolve('vite'))
const server = await createServer({root:cwd,server:{port:0}})
await server.listen()
try {
  const base = server.resolvedUrls?.local[0]
  assert(base)
  await promisify(execFile)('npm',['run','verify','--',base],{cwd})
  const url = base+'__favorites'
  async function get() {
    const ids:unknown = await (await fetch(url)).json()
    assert(Array.isArray(ids))
    return ids
  }
  assert.deepEqual(await get(), [])
  const put = (body:unknown) => fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await put(['bad'])).status,400)
  assert.equal((await put([1])).status,400)
  const responses = await Promise.all([1,3].map(id => put({id, marked:true})))
  assert(responses.every(response => response.ok))
  assert.deepEqual((await get()).sort(),[1,3])
  assert.equal((await put({id:3, marked:false})).ok,true)
  assert.deepEqual(await get(),[1])
  assert.deepEqual(JSON.parse(readFileSync(join(cwd,'.iterate/favorites.json'),'utf8')),[1])
  assert.equal((await fetch(base+'marked/1')).ok,true)
  if (process.env.PLAYWRIGHT) {
    const {chromium}:typeof import('playwright') = local(process.env.PLAYWRIGHT)
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
    try {
      const page = await browser.newPage({viewport:{width:375,height:700}})
      page.setDefaultTimeout(5000)
      await page.goto(base)
      await page.waitForURL(base+(deps?'3':'2'))
      const frame = page.frameLocator('iframe')
      await frame.getByRole('button').waitFor()
      const gridButton = page.getByRole('button',{name:'View design grid'})
      const grid = page.getByRole('dialog')
      const previews = () => grid.locator('iframe').evaluateAll(nodes => nodes.map(node => node.getAttribute('title')))
      await gridButton.click()
      await grid.getByRole('heading',{name:'Round 2'}).waitFor()
      assert.deepEqual(await previews(),deps ? ['Plain'] : ['Second','Plain'])
      await grid.getByRole('button',{name:'3 · Plain'}).click()
      await grid.waitFor({state:'hidden'})
      await page.waitForURL(base+'3')
      await page.getByLabel('More').click()
      await page.locator('select').selectOption('1')
      const input = frame.getByLabel('Example')
      await frame.locator('[data-iteration-focus]:focus').waitFor()
      await input.fill('test')
      await page.keyboard.press('Alt+Shift+ArrowLeft')
      await page.keyboard.press('Alt+Shift+H')
      assert.equal(await input.inputValue(),'test')
      await page.getByLabel('More').focus()
      await page.keyboard.press('Alt+Shift+H')
      await page.getByText('Show designs').click()
      await page.getByLabel('More').click()
      await page.locator('select').selectOption('2')
      await page.goBack()
      assert.equal(await frame.getByLabel('Example').inputValue(),'')
      await page.getByLabel('More').click()
      await page.locator('select').selectOption('marked')
      await page.waitForURL(base+'marked/1')
      await gridButton.click()
      await grid.getByRole('heading',{name:'Marked designs'}).waitFor()
      assert.deepEqual(await previews(),['First'])
      await page.keyboard.press('Escape')
      await grid.waitFor({state:'hidden'})
      const other = await page.context().newPage()
      other.setDefaultTimeout(5000)
      await other.goto(base+'1')
      await other.locator('input:checked').waitFor()
      await page.getByRole('checkbox').uncheck()
      await page.getByText('No marked designs yet.').waitFor()
      await other.locator('input:not(:checked)').waitFor()
      await other.close()
      assert.deepEqual(await get(),[])
    } finally { await browser.close() }
  }
  console.log('Passed',cwd)
} finally { await server.close() }
