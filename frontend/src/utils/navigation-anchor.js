export function resolveSamePageAnchor(href, currentHref) {
  const target = new URL(href, currentHref)
  const current = new URL(currentHref)
  const normalizePath = (pathname) => pathname.replace(/\/+$/, '') || '/'

  if (
    !target.hash ||
    target.origin !== current.origin ||
    normalizePath(target.pathname) !== normalizePath(current.pathname) ||
    target.search !== current.search
  ) {
    return ''
  }

  return target.hash
}

export function positionAnchorTarget(hash, { behavior = 'auto', offset = 75 } = {}) {
  if (!hash) return false

  const target = document.querySelector(hash)
  if (!target) return false

  const root = document.documentElement
  const previousSnapType = root.style.scrollSnapType
  const previousScrollBehavior = root.style.scrollBehavior
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const resolvedBehavior = reducedMotion ? 'auto' : behavior
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)

  root.style.scrollSnapType = 'none'
  if (resolvedBehavior === 'auto') root.style.scrollBehavior = 'auto'
  window.scrollTo({ top, left: 0, behavior: resolvedBehavior })

  const restore = () => {
    root.style.scrollSnapType = previousSnapType
    root.style.scrollBehavior = previousScrollBehavior
  }

  if (resolvedBehavior === 'smooth') {
    window.setTimeout(restore, 720)
  } else {
    window.requestAnimationFrame(restore)
  }

  return true
}
