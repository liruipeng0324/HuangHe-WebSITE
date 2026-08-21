export const HOMEPAGE_SNAP_SELECTOR = '.home-main > .home-screen:not(.hero-stage)'

export function shouldSnapHomepage({ isHome, innerWidth, homepageSnapInFlight }) {
  return Boolean(isHome) && Number(innerWidth) > 900 && !homepageSnapInFlight
}

export function findNearestHomepageScreen(elements) {
  let nearest = null
  let nearestDistance = Number.POSITIVE_INFINITY

  for (const element of elements || []) {
    const top = Number(element?.getBoundingClientRect?.().top)
    if (!Number.isFinite(top)) continue

    const distance = Math.abs(top)
    if (distance < nearestDistance) {
      nearest = element
      nearestDistance = distance
    }
  }

  return nearest
}

export function isHomepageHeroViewport(heroElement) {
  const rect = heroElement?.getBoundingClientRect?.()
  if (!rect) return false
  return Number(rect.top) <= 0 && Number(rect.bottom) > 0
}
