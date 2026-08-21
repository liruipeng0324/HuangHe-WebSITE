export const HOMEPAGE_SNAP_SELECTOR = '.home-main > .home-screen:not(.hero-stage)'
export const HOMEPAGE_SNAP_DISTANCE_RATIO = 0.18
export const HOMEPAGE_SNAP_MIN_DISTANCE = 72
export const HOMEPAGE_SNAP_MAX_DISTANCE = 160

export function shouldSnapHomepage({ isHome, innerWidth, homepageSnapInFlight }) {
  return Boolean(isHome) && Number(innerWidth) > 900 && !homepageSnapInFlight
}

export function getHomepageSnapDistance(innerHeight) {
  const height = Number(innerHeight)
  if (!Number.isFinite(height) || height <= 0) return HOMEPAGE_SNAP_MAX_DISTANCE
  return Math.min(
    HOMEPAGE_SNAP_MAX_DISTANCE,
    Math.max(HOMEPAGE_SNAP_MIN_DISTANCE, height * HOMEPAGE_SNAP_DISTANCE_RATIO),
  )
}

export function findNearestHomepageScreen(elements, { maxDistance = Number.POSITIVE_INFINITY } = {}) {
  let nearest = null
  let nearestDistance = Number.POSITIVE_INFINITY

  for (const element of elements || []) {
    const top = Number(element?.getBoundingClientRect?.().top)
    if (!Number.isFinite(top)) continue

    const distance = Math.abs(top)
    if (distance > maxDistance) continue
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
