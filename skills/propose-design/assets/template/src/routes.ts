/**
 * @param all Sorted by permanent ID.
 * @param selectedId Marked design selected during a save.
 */
export function resolveView<T extends {id:number, round:number}>(
  all: readonly T[],
  favorites: ReadonlySet<number>,
  path: string,
  selectedId?: number
) {
  const marked = path.startsWith('/marked/')
  const number = Number(path.split('/').at(-1))
  let items
  if (marked) {
    items = all.filter(item => favorites.has(item.id))
  } else {
    const linked = number > 0 ? all.find(item => item.id === number) : undefined
    const round = linked?.round ?? all.reduce((latest, item) => Math.max(latest, item.round), 0)
    items = all.filter(item => item.round === round)
  }
  const requested = marked && Number.isSafeInteger(number)
    ? number - 1
    : items.findIndex(item => item.id === number)
  const selected = marked && selectedId !== undefined ? items.findIndex(item => item.id === selectedId) : -1
  const index = selected >= 0 ? selected : Math.max(0, Math.min(requested, items.length - 1))
  return {marked, items, index, current: items.at(index)}
}
