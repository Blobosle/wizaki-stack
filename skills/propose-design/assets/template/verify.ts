import { entries, prototypeMarker } from './entries.ts'

const address = process.argv[2]
if (!address) throw Error('Usage: npm run verify -- <dev-server-url>')
const base = new URL(address)
const root = process.cwd()
const marker = prototypeMarker(root)
for (const page of entries(root).reverse()) {
  const url = new URL(page === 'index.html' ? '/' : '/' + page, base)
  const response = await fetch(url, {signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw Error(url + ' returned HTTP ' + response.status)
  const html = await response.text()
  if (!html.includes('<!-- entry: ' + page + ' -->'))
    throw Error(url + ' did not serve ' + page + '. Check the Vite dev server and HTML entry.')
  if (!html.includes(marker))
    throw Error(url + ' did not serve this prototype. Check the Vite dev server URL.')
  console.log('Verified', url.href)
}
