import {useEffect, useEffectEvent, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {designs} from './registry'
import {resolveView} from './routes.mjs'
import {Switcher} from './Switcher'
import {useFavorites} from './useFavorites'

function Shell() {
  const [{path, selectedId}, setRoute] = useState<{path:string, selectedId?:number}>({
    path:location.pathname
  })
  const frame = useRef<HTMLIFrameElement>(null)
  const marks = useFavorites()
  const view = resolveView(designs, marks.favorites, path, selectedId)
  const {current, index, marked} = view

  const back = useEffectEvent(() => navigate(location.pathname))
  useEffect(() => {
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])

  useEffect(() => {
    if (selectedId !== undefined && marks.busy) return
    const canonical = !current ? path : marked ? '/marked/'+(index+1) : '/'+current.id
    if (path !== canonical) history.replaceState(null, '', canonical)
    if (path !== canonical || selectedId !== undefined) setRoute({path:canonical})
  }, [path, current, index, marked, selectedId, marks.busy])

  function navigate(next:string) {
    if (next !== location.pathname) history.pushState(null, '', next)
    // A pending unmark can shift the position of the design just selected.
    const pending = marks.busy ? resolveView(designs, marks.favorites, next) : undefined
    setRoute({path:next, selectedId:pending?.marked ? pending.current?.id : undefined})
  }

  return <>
    {current ? <iframe key={current.id} ref={frame} title={current.name} src={current.src}/> :
      <main>{marks.busy ? 'Loading…' : marked ? 'No marked designs yet.' : 'No designs yet.'}</main>}
    {marks.error && <aside role="alert">Favorites unavailable. Reload to retry.</aside>}
    <Switcher frame={frame} view={view} marks={marks} navigate={navigate}/>
  </>
}

createRoot(document.getElementById('root')!).render(<Shell/>)
