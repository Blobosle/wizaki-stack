import {useEffect, useState, type RefObject} from 'react'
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

export function Switcher({frame, view, marks, navigate}: Props) {
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const {items, current, index, marked} = view
  const {favorites, busy, error, setMarked} = marks
  const saved = current && favorites.includes(current.id)

  function go(path:string) {
    navigate(path)
    setOpen(false)
  }

  function jump(position:number) {
    go(marked ? '/marked/'+(position+1) : '/'+items[position].id)
  }

  function move(delta:number) {
    if (items.length > 1) jump((index+delta+items.length) % items.length)
  }

  function toggleHidden() {
    setHidden(value => !value)
    setOpen(false)
  }

  useShortcuts(frame, move, () => setOpen(false), toggleHidden)
  useEffect(() => {
    if (!open) return
    const close = (event:Event) => {
      if (event.target instanceof Element && !event.target.closest('nav')) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  if (hidden) return <button className={styles.restore} onClick={toggleHidden}>Show designs</button>
  return <nav aria-label="Designs">
    <button disabled={items.length<2} aria-label="Previous" onClick={()=>move(-1)}>‹</button>
    <strong>{current ? current.id+' · '+current.name : 'Designs'}</strong>
    <button disabled={items.length<2} aria-label="Next" onClick={()=>move(1)}>›</button>
    {current && <label title="Mark design">
      <input type="checkbox" aria-label="Mark design" disabled={busy||error}
        checked={saved} onChange={()=>setMarked(current.id, !saved)}/>
      <span>{saved?'★':'☆'}</span>
    </label>}
    <button aria-label="More" aria-expanded={open} onClick={()=>setOpen(!open)}>⋮</button>
    {open && <section>
      <label>Collection
        <select value={marked?'marked':current?.round ?? ''} onChange={event=>{
          const value = event.target.value
          if (value === 'marked') return go('/marked/1')
          const first = designs.find(item => item.round === Number(value))
          if (first) go('/'+first.id)
        }}>
          {rounds.map(r=><option key={r} value={r}>Round {r}</option>)}
          <option value="marked">Marked · {favorites.length}</option>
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
