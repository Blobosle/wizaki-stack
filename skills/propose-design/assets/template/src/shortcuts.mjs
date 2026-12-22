export function shortcut(event) {
  if (event.defaultPrevented || event.isComposing) return
  if (event.key === 'Escape') return 'close'
  if (!event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return
  // The path can include elements from another window or a shadow tree.
  if (event.composedPath().some(node =>
    node.isContentEditable || node.matches?.('input, textarea, select')
  )) return
  if (event.code === 'ArrowLeft') return 'previous'
  if (event.code === 'ArrowRight') return 'next'
  if (event.code === 'KeyH') return 'hide'
}

// Return false only while the section is still pending.
export function focusSection(doc) {
  if (doc.activeElement && doc.activeElement !== doc.body) return true
  const section = doc.querySelector('[data-iteration-focus]')
  if (!section) return false
  section.focus({preventScroll:true})
  section.scrollIntoView()
  return true
}
