import { hash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { isMetadata, isPositiveInteger } from './contracts.ts'

export function prototypeMarker(root:string) {
  return '<!-- prototype: ' + hash('sha256', realpathSync(root)) + ' -->'
}

export function entries(root:string) {
  const pages = ['index.html']
  const dir = join(root, 'iterations')
  if (!existsSync(dir)) return pages
  const ids = new Set<number>()
  for (const folder of readdirSync(dir, {withFileTypes:true})) {
    if (folder.isSymbolicLink() && statSync(join(dir, folder.name), {throwIfNoEntry:false})?.isDirectory())
      throw Error('Iteration directory cannot be a symbolic link: iterations/' + folder.name)
    if (!folder.isDirectory()) continue
    const path = 'iterations/' + folder.name
    const id = Number(folder.name)
    if (!/^\d{3,}$/.test(folder.name) || !isPositiveInteger(id)) throw Error('Invalid iteration ID in ' + path)
    if (ids.has(id)) throw Error('Duplicate iteration ID in ' + path)
    ids.add(id)
    for (const file of ['index.html', 'metadata.json']) {
      if (!statSync(join(root, path, file), {throwIfNoEntry:false})?.isFile())
        throw Error('Missing ' + path + '/' + file)
    }
    const metadata = path + '/metadata.json'
    let data:unknown
    try { data = JSON.parse(readFileSync(join(root, metadata), 'utf8')) }
    catch (cause) { throw Error('Cannot read ' + metadata, {cause}) }
    if (!isMetadata(data))
      throw Error(metadata + ' requires a name, positive round and positive parent ID or null')
    pages.push(path + '/index.html')
  }
  return pages.sort()
}
