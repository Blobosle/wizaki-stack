export type Metadata = {name:string, round:number, parent:number|null}
export type FavoriteEdit = {id:number, marked:boolean}

export function isPositiveInteger(value:unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function isMetadata(value:unknown): value is Metadata {
  return typeof value === 'object' && value !== null &&
    'name' in value && typeof value.name === 'string' && value.name.trim() !== '' &&
    'round' in value && isPositiveInteger(value.round) &&
    'parent' in value && (value.parent === null || isPositiveInteger(value.parent))
}

export function isFavoriteEdit(value:unknown): value is FavoriteEdit {
  return typeof value === 'object' && value !== null &&
    'id' in value && isPositiveInteger(value.id) &&
    'marked' in value && typeof value.marked === 'boolean'
}

export function isFavorites(value:unknown): value is number[] {
  return Array.isArray(value) && value.every(isPositiveInteger)
}
