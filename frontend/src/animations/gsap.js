import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* 检查用户是否开启了减少动效 */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* 标准 ease — taste skill MOTION_INTENSITY 4 档位 */
export const EASE_OUT = 'power3.out'
export const EASE_IN_OUT = 'power2.inOut'

/* 创建 GSAP context，自动绑定到组件生命周期 */
export function createGsapContext(rootEl, animations) {
  const ctx = gsap.context((self) => {
    animations(self)
  }, rootEl)
  return ctx
}

/* 轻量 parallax：向下滚动时元素上移 */
export function parallax(el, opts = {}) {
  const { distance = 40, trigger = el, start = 'top bottom', end = 'bottom top' } = opts
  if (prefersReducedMotion()) return
  return gsap.fromTo(el, { y: 0 }, {
    y: -distance,
    ease: 'none',
    scrollTrigger: { trigger, start, end, scrub: 0.6 },
  })
}

/* 数字滚动计数器 */
export function animateCounter(target, from, to, duration, onUpdate, onComplete, precision = 0) {
  const factor = 10 ** precision
  return gsap.fromTo(target, { value: from }, {
    value: to,
    duration: duration / 1000,
    ease: EASE_OUT,
    onUpdate() {
      const value = precision > 0
        ? Math.round(target.value * factor) / factor
        : Math.round(target.value)
      onUpdate?.(value)
    },
    onComplete() { onComplete?.() },
  })
}

/* 滚动 stagger 入场 */
export function scrollStagger(els, opts = {}) {
  const { fromY = 28, stagger = 0.08, duration = 0.55, trigger, start = 'top 88%' } = opts
  if (prefersReducedMotion()) {
    gsap.set(els, { opacity: 1, y: 0 })
    return
  }
  return gsap.fromTo(els, { opacity: 0, y: fromY }, {
    opacity: 1,
    y: 0,
    duration,
    stagger,
    ease: EASE_OUT,
    scrollTrigger: { trigger: trigger || els[0], start },
  })
}

/* 标题滚动淡入 */
export function scrollFadeIn(el, opts = {}) {
  const { fromY = 16, duration = 0.6, start = 'top 90%' } = opts
  if (prefersReducedMotion()) {
    gsap.set(el, { opacity: 1, y: 0 })
    return
  }
  return gsap.fromTo(el, { opacity: 0, y: fromY }, {
    opacity: 1,
    y: 0,
    duration,
    ease: EASE_OUT,
    scrollTrigger: { trigger: el, start },
  })
}

/* 批量标题滚动淡入 — 作用于范围内所有匹配选择器的元素 */
export function scrollFadeInAll(selector, scope, opts = {}) {
  const { fromY = 16, stagger = 0.1, duration = 0.55, start = 'top 88%' } = opts
  if (prefersReducedMotion()) {
    gsap.set(selector, { opacity: 1, y: 0 })
    return
  }
  return gsap.fromTo(selector, { opacity: 0, y: fromY }, {
    opacity: 1,
    y: 0,
    duration,
    stagger,
    ease: EASE_OUT,
    scrollTrigger: { trigger: scope, start },
  })
}

export { gsap, ScrollTrigger }

/* 页面退出：淡出后导航 */
let isPageExiting = false

function resetPageExitState() {
  isPageExiting = false
  sessionStorage.removeItem('tx')
  document.getElementById('tx-overlay')?.remove()
  const main = document.querySelector('.site-shell, .internal-page')
  if (main) {
    main.style.removeProperty('transition')
    main.style.removeProperty('transform')
    main.style.removeProperty('opacity')
  }
}

// Back/forward cache restores the previous DOM exactly as it was before leaving.
// Clear the exit overlay and inline fade styles whenever such a page is shown again.
window.addEventListener('pageshow', resetPageExitState)

export function pageExit(href) {
  // Ignore repeated clicks while the first navigation is already in flight.
  if (isPageExiting) return
  isPageExiting = true
  if (prefersReducedMotion()) {
    window.location.href = href
    return
  }
  sessionStorage.setItem('tx', '1')
  /* 退出方向感：内容轻微上移 + 微淡 */
  const main = document.querySelector('.site-shell, .internal-page')
  if (main) {
    main.style.transition = 'transform 100ms ease-out, opacity 100ms ease-out'
    main.style.transform = 'translateY(-8px)'
    main.style.opacity = '0.85'
  }
  const overlay = document.createElement('div')
  overlay.id = 'tx-overlay'
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;' +
    'background:var(--hh-blue-50);opacity:0;' +
    'transition:opacity 120ms ease-out;'
  document.body.appendChild(overlay)
  requestAnimationFrame(() => { overlay.style.opacity = '1' })
  // Perform exactly one navigation. Two competing timers can issue duplicate
  // requests and leave the transition overlay covering a page during reload.
  setTimeout(() => { window.location.href = href }, 130)
}
