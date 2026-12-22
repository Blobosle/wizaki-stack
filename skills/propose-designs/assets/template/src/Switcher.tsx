import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject} from 'react'
import {designs, rounds, type View} from './registry'
import type {useFavorites} from './useFavorites'
import {useShortcuts} from './useShortcuts'
import styles from './shell.module.css'

type Props = {
  frame: RefObject<HTMLIFrameElement|null>
  view: View
  marks: ReturnType<typeof useFavorites>
  navigate: (path:string) => void
}

function DesignName({text}: {text:string}) {
  const measure = useRef<HTMLSpanElement>(null)
  const [fullWidth, setFullWidth] = useState(0)

  useLayoutEffect(() => {
    // Measure against the resting width even while the visible title expands.
    const node = measure.current!
    const update = () => setFullWidth(node.scrollWidth > node.clientWidth ? node.scrollWidth + 1 : 0)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return <strong className={styles.name} tabIndex={fullWidth ? 0 : undefined}
    style={{'--full-width':fullWidth+'px'} as CSSProperties}>
    <span ref={measure} aria-hidden="true" className={styles.measure}>{text}</span>
    <span className={styles.title}>{text}</span>
  </strong>
}

function ProposalGrid({view, favorites, jump, close}: {
  view:View
  favorites:ReadonlySet<number>
  jump:(position:number) => void
  close:() => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const {items, current, index, marked} = view

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return <dialog ref={dialog} className={styles.gallery} aria-labelledby="grid-title"
    onClose={close} onClick={event=>{if (event.target === event.currentTarget) close()}}>
    <header>
      <h2 id="grid-title">{marked ? 'Marked designs' : current ? 'Round '+current.round : 'Designs'}</h2>
      <span>{items.length}</span>
      <button aria-label="Close grid" onClick={close}>×</button>
    </header>
    <div className={styles.grid}>
      {items.map((item,i)=><div key={item.id} className={styles.tile}>
        <div className={styles.preview} inert>
          <iframe src={item.src} title={item.name} loading="lazy" tabIndex={-1}/>
        </div>
        <button aria-current={index===i} onClick={()=>jump(i)}>
          <span>{item.id} · {item.name}</span>
          {favorites.has(item.id) && <span aria-label="Marked">★</span>}
        </button>
      </div>)}
      {!items.length && <p>{marked ? 'No marked designs yet.' : 'No designs yet.'}</p>}
    </div>
  </dialog>
}

export function Switcher({frame, view, marks, navigate}: Props) {
  const [hidden, setHidden] = useState(false)
  const [panel, setPanel] = useState<'menu'|'grid'|null>(null)
  const open = panel === 'menu'
  const {items, current, index, marked} = view
  const {favorites, busy, error, setMarked} = marks
  const saved = current && favorites.has(current.id)
  const title = current ? current.id+' · '+current.name : 'Designs'

  function go(path:string) {
    navigate(path)
    setPanel(null)
  }

  function jump(position:number) {
    go(marked ? '/marked/'+(position+1) : '/'+items[position].id)
  }

  function move(delta:number) {
    if (items.length > 1) jump((index+delta+items.length) % items.length)
  }

  function toggleHidden() {
    setHidden(value => !value)
    setPanel(null)
  }

  useShortcuts(current?.id, frame, move, () => setPanel(null), toggleHidden)
  useEffect(() => {
    if (!open) return
    const close = (event:Event) => {
      if (event.target instanceof Element && !event.target.closest('nav')) setPanel(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  if (hidden) return <button className={styles.restore} onClick={toggleHidden}>Show designs</button>
  return <nav aria-label="Designs">
    <button aria-label="View design grid" title="View design grid" aria-haspopup="dialog"
      onClick={()=>setPanel('grid')}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="2" y="2" width="6" height="6" rx="1.25"/><rect x="12" y="2" width="6" height="6" rx="1.25"/>
        <rect x="2" y="12" width="6" height="6" rx="1.25"/><rect x="12" y="12" width="6" height="6" rx="1.25"/>
      </svg>
    </button>
    {panel === 'grid' && <ProposalGrid view={view} favorites={favorites} jump={jump} close={()=>setPanel(null)}/>}
    <button disabled={items.length<2} aria-label="Previous" onClick={()=>move(-1)}>‹</button>
    <DesignName key={title} text={title}/>
    <button disabled={items.length<2} aria-label="Next" onClick={()=>move(1)}>›</button>
    {current && <label title="Mark design">
      <input type="checkbox" aria-label="Mark design" disabled={busy||error}
        checked={saved} onChange={()=>setMarked(current.id, !saved)}/>
      <span>{saved?'★':'☆'}</span>
    </label>}
    <button aria-label="More" aria-expanded={open} onClick={()=>setPanel(open ? null : 'menu')}>⋮</button>
    {open && <section>
      <label>Collection
        <select value={marked?'marked':current?.round ?? ''} onChange={event=>{
          const value = event.target.value
          if (value === 'marked') return go('/marked/1')
          const first = designs.find(item => item.round === Number(value))
          if (first) go('/'+first.id)
        }}>
          {rounds.map(r=><option key={r} value={r}>Round {r}</option>)}
          <option value="marked">Marked · {favorites.size}</option>
        </select>
      </label>
      {items.map((item,i)=><button key={item.id} aria-current={index===i} onClick={()=>jump(i)}>
        {item.id} · {item.name}{item.parent && '  /  from '+item.parent}
      </button>)}
      <small>Alt Shift ← / → to switch</small>
      <button onClick={toggleHidden}>Hide switcher · Alt Shift H</button>
    </section>}
  </nav>
}
