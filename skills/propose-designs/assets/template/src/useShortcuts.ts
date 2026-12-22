import {useEffectEvent, useLayoutEffect, useRef, type RefObject} from 'react'
import {focusSection, shortcut} from './shortcuts'

export function useShortcuts(
  designId: number|undefined,
  frame: RefObject<HTMLIFrameElement|null>,
  move: (delta:number) => void,
  close: () => void,
  toggleHidden: () => void
) {
  // A new design mounts a new iframe. Shell rerenders must not restart autofocus.
  const settled = useRef<HTMLIFrameElement|null>(null)
  const onClose = useEffectEvent(close)
  const key = useEffectEvent((event:KeyboardEvent) => {
    switch (shortcut(event)) {
      case 'close': return close()
      case 'previous': move(-1); break
      case 'next': move(1); break
      case 'hide': toggleHidden(); break
      default: return
    }
    event.preventDefault()
  })

  useLayoutEffect(() => {
    const element = frame.current
    const listeners = new AbortController()
    const focus = new AbortController()
    let childListeners: AbortController|undefined
    let observer: MutationObserver|undefined

    function stopFocus() {
      settled.current = element
      focus.abort()
      observer?.disconnect()
    }
    function listen(target:Window, signal:AbortSignal) {
      target.addEventListener('keydown', key, {signal})
      if (settled.current !== element) {
        const untilSettled = AbortSignal.any([signal, focus.signal])
        for (const type of ['keydown', 'pointerdown', 'wheel', 'focusin']) {
          target.addEventListener(type, stopFocus, {signal:untilSettled, capture:true, passive:true})
        }
      }
    }
    function attach() {
      childListeners?.abort()
      observer?.disconnect()
      observer = undefined
      const doc = element?.contentDocument
      const child = doc?.defaultView
      if (!doc || !child) return
      childListeners = new AbortController()
      const {signal} = childListeners
      listen(child, signal)
      child.addEventListener('pointerdown', onClose, {signal, capture:true})
      if (settled.current === element || doc.readyState !== 'complete' || doc.URL === 'about:blank') return
      if (focusSection(doc)) return stopFocus()
      observer = new MutationObserver(() => {
        if (focusSection(doc)) stopFocus()
      })
      observer.observe(doc, {subtree:true, childList:true, attributeFilter:['data-iteration-focus']})
    }
    listen(window, listeners.signal)
    element?.addEventListener('load', attach, {signal:listeners.signal})
    attach()
    return () => {
      listeners.abort()
      childListeners?.abort()
      observer?.disconnect()
    }
  }, [frame, designId])
}
