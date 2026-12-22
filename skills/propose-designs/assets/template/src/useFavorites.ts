import {useCallback, useEffect, useRef, useState} from 'react'
import {designs} from './registry'
import {isFavorites, type FavoriteEdit} from '../contracts'

const designIds = new Set(designs.map(item => item.id))

export function useFavorites() {
  const [favorites, setFavorites] = useState(() => new Set<number>())
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState(false)
  const channel = useRef<BroadcastChannel | null>(null)
  const pending = useRef(Promise.resolve())

  // Keep refreshes in order with writes, even when another tab edits during a save.
  const sync = useCallback((edit?:FavoriteEdit) => {
    pending.current = pending.current.then(async () => {
      try {
        const response = await fetch('/__favorites', edit && {
          method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(edit)
        })
        if (!response.ok) throw Error('Favorites unavailable')
        const ids:unknown = await response.json()
        if (!isFavorites(ids)) throw Error('Invalid favorites')
        const next = new Set(ids.filter(id => designIds.has(id)))
        setFavorites(previous => {
          if (previous.size !== next.size) return next
          for (const id of next) if (!previous.has(id)) return next
          return previous
        })
        setError(false)
        if (edit) channel.current?.postMessage('changed')
      } catch {
        setError(true)
      }
    })
    return pending.current
  }, [])

  useEffect(() => {
    const refresh = () => { void sync() }
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('iterate-favorites')
      channel.current.onmessage = refresh
    }
    window.addEventListener('focus', refresh)
    sync().then(() => setBusy(false))
    return () => {
      window.removeEventListener('focus', refresh)
      channel.current?.close()
      channel.current = null
    }
  }, [sync])

  function setMarked(id:number, marked:boolean) {
    setBusy(true)
    sync({id, marked}).then(() => setBusy(false))
  }

  return {favorites, busy, error, setMarked}
}
