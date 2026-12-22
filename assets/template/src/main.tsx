import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {designs} from './registry'
import {resolveView} from './routes.mjs'
import {Switcher} from './Switcher'
import {useFavorites} from './useFavorites'

function Shell() {
  const [path, setPath] = useState(location.pathname)
  const frame = useRef<HTMLIFrameElement>(null)
  const marks = useFavorites()
  const view = resolveView(designs, marks.favorites, path)
  const {current, index, marked} = view

  useEffect(() => {
    const back = () => setPath(location.pathname)
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])

  useEffect(() => {
    if (!current) return
    const canonical = marked ? '/marked/'+(index+1) : '/'+current.id
    if (path !== canonical) {
      history.replaceState(null, '', canonical)
      setPath(canonical)
    }
  }, [path, current, index, marked])

  function navigate(next:string) {
    if (next !== location.pathname) history.pushState(null, '', next)
    setPath(next)
  }

  return <>
    {current ? <iframe key={current.id} ref={frame} title={current.name} src={current.src}/> :
      <main>{marks.busy ? 'Loading…' : marked ? 'No marked designs yet.' : 'No designs yet.'}</main>}
    {marks.error && <aside role="alert">Favorites unavailable. Reload to retry.</aside>}
    <Switcher frame={frame} view={view} marks={marks} navigate={navigate}/>
  </>
}

createRoot(document.getElementById('root')!).render(<Shell/>)
