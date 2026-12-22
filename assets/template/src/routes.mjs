/**
 * @template {{id:number,round:number}} T
 * @param {T[]} all Sorted by permanent ID.
 * @param {number[]} favorites
 * @param {string} path
 */
export function resolveView(all, favorites, path) {
  const marked = path.startsWith('/marked/')
  const number = Number(path.split('/').at(-1))
  const round = all.find(item => item.id === number)?.round ?? all.at(-1)?.round
  const items = marked ? all.filter(item => favorites.includes(item.id))
                       : all.filter(item => item.round === round)
  const requested = marked && Number.isSafeInteger(number)
    ? number - 1
    : items.findIndex(item => item.id === number)
  const index = Math.max(0, Math.min(requested, items.length - 1))
  return {marked, items, index, current: items[index]}
}
