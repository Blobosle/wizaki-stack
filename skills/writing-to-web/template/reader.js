const nav = document.querySelector('main > nav')
if (nav) connectContents(nav)

function connectContents(nav) {
  const button = nav.querySelector('button')
  const fold = nav.querySelector('.fold')
  const view = nav.querySelector('.viewport')
  const track = nav.querySelector('.track')
  // Pandoc's generated toc- IDs can shadow IDs in the article.
  for (const item of track.querySelectorAll('[id]')) item.removeAttribute('id')
  const links = [...track.querySelectorAll('a')]
  const sections = links.map(link => document.getElementById(link.getAttribute('href').slice(1)))
  if (sections.includes(null)) return
  if (sections[1]?.matches('article > :first-child')) links[0].textContent = 'Top'
  for (const section of sections.slice(1)) {
    section.tabIndex = -1
    const heading = section.querySelector('h2')
    if (heading && !heading.querySelector('a')) {
      const anchor = document.createElement('a')
      anchor.href = '#' + encodeURIComponent(section.id)
      anchor.append(...heading.childNodes)
      heading.append(anchor)
    }
  }

  let active
  function align() {
    if (fold.inert || !active) return
    const {offsetTop: y, offsetHeight: h} = active
    const {scrollTop, clientHeight} = view
    track.style.setProperty('--y', y + 'px')
    track.style.setProperty('--h', h + 'px')
    if (view.matches(':focus-within')) return
    if (y < scrollTop) view.scrollTop = y
    else if (y + h > scrollTop + clientHeight) {
      view.scrollTop = Math.min(y, y + h - clientHeight)
    }
  }

  function current() {
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
    // Several short sections can share the same final scroll position.
    if (bottom && location.hash) {
      const index = sections.indexOf(document.querySelector(':target'))
      if (index >= 0 && sections[index].getBoundingClientRect().top >= 0) return links[index]
    }
    if (bottom && scrollY > 0) return links.at(-1)
    let index = 0, end = sections.length
    while (index + 1 < end) {
      const mid = Math.floor((index + end) / 2)
      if (sections[mid].getBoundingClientRect().top <= innerHeight / 4) index = mid
      else end = mid
    }
    return links[index]
  }

  function update(resized = false) {
    const link = current()
    if (active !== link) {
      active?.removeAttribute('aria-current')
      active = link
      active.setAttribute('aria-current', 'location')
    } else if (!resized) return
    align()
  }

  function show(open) {
    fold.inert = !open
    button.setAttribute('aria-expanded', String(open))
    button.setAttribute('aria-label', open ? 'Hide contents' : 'Show contents')
    button.querySelector('.action').textContent = open ? 'Hide' : 'Show contents'
    align()
  }
  const key = 'echo:toc:51'
  try { show(sessionStorage.getItem(key) !== 'hidden') } catch {}
  button.onclick = () => {
    show(fold.inert)
    try { sessionStorage.setItem(key, fold.inert ? 'hidden' : 'open') } catch {}
  }
  nav.onkeydown = event => {
    if (event.key === 'Escape' && !fold.inert) {
      button.focus({preventScroll: true})
      button.click()
    }
  }
  const observer = new ResizeObserver(() => update(true))
  observer.observe(document.body)
  observer.observe(view)
  for (const event of ['scroll', 'hashchange', 'resize']) {
    window.addEventListener(event, () => update(), {passive: true})
  }
  update()
}
