import { defineConfig, normalizePath } from 'vite'
import { join, relative } from 'node:path'
import { entries, prototypeMarker } from './entries.ts'
import { feedback } from './favorites.ts'

const root = import.meta.dirname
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
