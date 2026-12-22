import { defineConfig, normalizePath } from 'vite'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entries, prototypeMarker } from './entries.mjs'
import { feedback } from './favorites.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const marker = prototypeMarker(root)
const input = entries(root).map(page => join(root, page))

export default defineConfig({
  plugins:[
    {name:'iteration-feedback', configureServer:feedback, configurePreviewServer:feedback},
    {
      name:'iteration-entry', apply:'serve',
      transformIndexHtml(html, {filename}) {
        // Vite's SPA fallback can return the shell with status 200 for a missing entry.
        const page = normalizePath(relative(root, filename))
        return html + marker + '<!-- entry: ' + page + ' -->'
      }
    }
  ],
  server:{watch:{ignored:['**/.iterate/**']}},
  build:{rolldownOptions:{input}}
})
