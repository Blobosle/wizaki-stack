import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const validId = id => Number.isSafeInteger(id) && id > 0

function readFavorites(file) {
  let ids
  try {
    ids = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return new Set()
    throw error
  }
  if (!Array.isArray(ids) || !ids.every(validId)) throw Error('Invalid favorites')
  return new Set(ids)
}

export function feedback(server) {
  const folder = join(server.config.root, '.iterate')
  const file = join(folder, 'favorites.json')
  server.middlewares.use('/__favorites', async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (req.method === 'GET') return res.end(JSON.stringify([...readFavorites(file)]))
      if (req.method !== 'PUT' || req.headers['content-type'] !== 'application/json' ||
          req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end()
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 65536) return res.writeHead(413).end()
      }
      let edit
      try { edit = JSON.parse(body) }
      catch { return res.writeHead(400).end() }
      if (!validId(edit?.id) || typeof edit.marked !== 'boolean') return res.writeHead(400).end()

      // Keep the read through rename synchronous so another tab cannot interleave its edit.
      const ids = readFavorites(file)
      if (edit.marked) ids.add(edit.id)
      else ids.delete(edit.id)
      const data = JSON.stringify([...ids])
      mkdirSync(folder, {recursive:true})
      writeFileSync(file + '.tmp', data)
      renameSync(file + '.tmp', file)
      res.end(data)
    } catch {
      res.writeHead(500).end()
    }
  })
}
