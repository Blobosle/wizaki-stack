import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'

const destination = process.argv[2]
if (!destination) throw Error('Pass the destination directory')
const target = resolve(destination)
if (existsSync(target) && readdirSync(target).length) throw Error('Destination must be empty')
mkdirSync(target, {recursive:true})
cpSync(new URL('../assets/template/', import.meta.url), target, {
  recursive:true, force:false, errorOnExist:true,
  filter: path => !/(^|\/)(node_modules|dist|\.iterate)$/.test(path)
})
for (const dir of ['iterations','shared']) mkdirSync(join(target,dir),{recursive:true})
console.log(target)
