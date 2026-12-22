import { hash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join } from 'node:path'

const positive = n => Number.isSafeInteger(n) && n > 0

export function prototypeMarker(root) {
  return '<!-- prototype: ' + hash('sha256', realpathSync(root)) + ' -->'
}

export function entries(root) {
  const pages = ['index.html']
  const dir = join(root, 'iterations')
  if (!existsSync(dir)) return pages
  const ids = new Set()
  for (const folder of readdirSync(dir, {withFileTypes:true})) {
    if (folder.isSymbolicLink() && statSync(join(dir, folder.name), {throwIfNoEntry:false})?.isDirectory())
      throw Error('Iteration directory cannot be a symbolic link: iterations/' + folder.name)
    if (!folder.isDirectory()) continue
    const path = 'iterations/' + folder.name
    const id = Number(folder.name)
    if (!/^\d{3,}$/.test(folder.name) || !positive(id)) throw Error('Invalid iteration ID in ' + path)
    if (ids.has(id)) throw Error('Duplicate iteration ID in ' + path)
    ids.add(id)
    for (const file of ['index.html', 'metadata.json']) {
      if (!statSync(join(root, path, file), {throwIfNoEntry:false})?.isFile())
        throw Error('Missing ' + path + '/' + file)
    }
    const metadata = path + '/metadata.json'
    let data
    try { data = JSON.parse(readFileSync(join(root, metadata), 'utf8')) }
    catch (cause) { throw Error('Cannot read ' + metadata, {cause}) }
    if (typeof data?.name !== 'string' || !data.name.trim() || !positive(data.round) ||
        !(data.parent === null || positive(data.parent)))
      throw Error(metadata + ' requires a name, positive round and positive parent ID or null')
    pages.push(path + '/index.html')
  }
  return pages.sort()
}
