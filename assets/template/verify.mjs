import { entries } from './entries.mjs'

if (!process.argv[2]) throw Error('Usage: npm run verify -- <dev-server-url>')
const base = new URL(process.argv[2])
for (const page of entries(process.cwd())) {
  const url = new URL(page === 'index.html' ? '/' : '/' + page, base)
  const response = await fetch(url, {signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw Error(url + ' returned HTTP ' + response.status)
  if (!(await response.text()).includes('<!-- entry: ' + page + ' -->'))
    throw Error(url + ' did not serve ' + page + '. Check the Vite dev server and HTML entry.')
  console.log('Verified', url.href)
}
