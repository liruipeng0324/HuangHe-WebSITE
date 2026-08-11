import { createApp } from 'vue'
import App from './App.vue'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import './style.css'
import './contact.css'
import './theme.css'

const app = createApp(App)

app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      cssLayer: false,
      // PrimeVue is intentionally light-only until a complete dark palette exists.
      darkModeSelector: 'none',
      prefix: 'p',
    },
  },
})

app.mount('#app')

/* Page enter: fade out transition overlay */
;(function () {
  const overlay = document.getElementById('tx-overlay')
  if (!overlay) return
  overlay.style.transition = 'opacity 200ms ease-out'
  requestAnimationFrame(() => {
    overlay.style.opacity = '0'
    setTimeout(() => {
      overlay.remove()
      sessionStorage.removeItem('tx')
    }, 220)
  })
})()


/* First load only: enable CSS page-enter animation */
if (!document.getElementById('tx-overlay')) {
  document.documentElement.classList.add('first-load')
  window.setTimeout(() => document.documentElement.classList.remove('first-load'), 260)
}

// A page restored from the back/forward cache keeps the previous DOM state.
// Never allow the one-shot entry animation to restart and hold the shell at opacity: 0.
window.addEventListener('pageshow', () => {
  document.documentElement.classList.remove('first-load')
})

/* Global: intercept internal navigation for page exit transition */
document.addEventListener('click', (e) => {
  const link = e.target.closest('a')
  if (!link) return
  // SiteHeader owns navigation links, including same-page anchor reloads.
  // Do not run the global exit transition a second time for those clicks.
  if (link.closest('.site-header')) return
  const href = link.getAttribute('href')
  if (!href) return
  if (href.startsWith('http') || href.startsWith('//') || href.startsWith('#')) return
  if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return
  if (link.getAttribute('data-no-transition') !== null) return
  e.preventDefault()
  pageExit(href)
})
import { pageExit } from './animations/gsap.js'
