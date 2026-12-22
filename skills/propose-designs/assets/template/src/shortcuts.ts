const chords = new Map<string, 'previous' | 'next' | 'hide'>([
  ['ArrowLeft', 'previous'],
  ['ArrowRight', 'next'],
  ['KeyH', 'hide']
])

export type ShortcutEvent = Pick<KeyboardEvent,
  'key' | 'code' | 'defaultPrevented' | 'isComposing' | 'altKey' | 'shiftKey' | 'metaKey' | 'ctrlKey'
> & {composedPath(): object[]}

// The path can include elements from another window or a shadow tree.
function isEditing(node: object): boolean {
  return ('isContentEditable' in node && node.isContentEditable === true) ||
    ('matches' in node && typeof node.matches === 'function' && node.matches('input, textarea, select'))
}

export function shortcut(event: ShortcutEvent) {
  if (event.defaultPrevented || event.isComposing) return
  if (event.key === 'Escape') return 'close'
  if (!event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return
  const action = chords.get(event.code)
  if (action && !event.composedPath().some(isEditing)) return action
}

type FocusDocument = {
  activeElement: object | null
  body: object
  querySelector(selector:string): Pick<HTMLElement, 'focus' | 'scrollIntoView'> | null
}

// Return false only while the section is still pending.
export function focusSection(doc: FocusDocument) {
  if (doc.activeElement && doc.activeElement !== doc.body) return true
  const section = doc.querySelector('[data-iteration-focus]')
  if (!section) return false
  section.focus({preventScroll:true})
  section.scrollIntoView()
  return true
}
