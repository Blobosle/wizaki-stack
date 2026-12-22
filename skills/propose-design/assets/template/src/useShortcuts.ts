import {useLayoutEffect, useRef, type RefObject} from 'react'
import {focusSection, shortcut} from './shortcuts.mjs'

export function useShortcuts(
  frame: RefObject<HTMLIFrameElement|null>,
  move: (delta:number) => void,
  close: () => void,
  toggleHidden: () => void
) {
  // A new design mounts a new iframe. Shell rerenders must not restart autofocus.
  const settled = useRef<HTMLIFrameElement|null>(null)
  useLayoutEffect(() => {
    const element = frame.current
    const listeners = new AbortController()
    const {signal} = listeners
    let observer: MutationObserver|undefined

    function stopFocus() {
      settled.current = element
      observer?.disconnect()
    }
    function key(event:KeyboardEvent) {
      switch (shortcut(event)) {
        case 'close': return close()
        case 'previous': move(-1); break
        case 'next': move(1); break
        case 'hide': toggleHidden(); break
        default: return
      }
      event.preventDefault()
    }
    function listen(target:Window) {
      target.addEventListener('keydown', key, {signal})
      if (settled.current !== element) {
        for (const type of ['keydown', 'pointerdown', 'wheel', 'focusin']) {
          target.addEventListener(type, stopFocus, {signal, capture:true, passive:true})
        }
      }
    }
    function attach() {
      const doc = element?.contentDocument
      const child = doc?.defaultView
      if (!doc || !child) return
      listen(child)
      child.addEventListener('pointerdown', close, {signal, capture:true})
      if (settled.current === element || doc.readyState !== 'complete' || doc.URL === 'about:blank') return
      if (focusSection(doc)) return stopFocus()
      observer?.disconnect()
      observer = new MutationObserver(() => {
        if (focusSection(doc)) stopFocus()
      })
      observer.observe(doc, {subtree:true, childList:true, attributeFilter:['data-iteration-focus']})
    }
    listen(window)
    element?.addEventListener('load', attach, {signal})
    attach()
    return () => {
      listeners.abort()
      observer?.disconnect()
    }
  })
}
