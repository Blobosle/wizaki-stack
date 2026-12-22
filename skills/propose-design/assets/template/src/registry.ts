import type {resolveView} from './routes.mjs'

type Metadata = {name:string, round:number, parent:number|null}
const files = import.meta.glob<Metadata>('../iterations/*/metadata.json', {eager:true, import:'default'})

export const designs = Object.entries(files).map(([path, metadata]) => {
  const folder = path.split('/')[2]
  return {...metadata, id:Number(folder), src:'/iterations/'+folder+'/index.html'}
}).sort((a,b) => a.id-b.id)

export type View = ReturnType<typeof resolveView<typeof designs[number]>>
export const rounds = [...new Set(designs.map(item => item.round))].sort((a,b) => b-a)
