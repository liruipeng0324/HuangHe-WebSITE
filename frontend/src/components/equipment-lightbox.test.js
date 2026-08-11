import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const component = readFileSync(
  path.join(import.meta.dirname, 'ProductionEquipment.vue'),
  'utf8',
)

describe('shared equipment lightbox static contract', () => {
  it('uses native buttons for image-bearing cards and preserves image semantics', () => {
    const imageTrigger = component.match(/<button(?=[^>]*v-if="item\.image")(?=[^>]*class="production-equipment-image-trigger")[^>]*>[\s\S]*?<\/button>/)?.[0]

    assert.ok(imageTrigger, 'image-bearing cards should expose a native button')
    assert.match(imageTrigger, /type="button"/)
    assert.match(imageTrigger, /@click="openLightbox\(item,\s*pageIndex \* pageSize \+ itemIndex,\s*\$event\)"/)
    assert.match(imageTrigger, /:title="item\.title"/)
    assert.match(imageTrigger, /<img v-if="item\.image" :src="item\.image" :alt="item\.title" loading="lazy">/)
    assert.match(component, /<div v-else class="production-equipment-placeholder"/)
  })

  it('exposes a labelled modal dialog with current image and equipment name', () => {
    assert.match(component, /<Transition name="equipment-lightbox">/)
    assert.match(component, /<div(?=[^>]*v-if="isLightboxOpen")(?=[^>]*class="equipment-lightbox")[^>]*role="dialog"[^>]*aria-modal="true"/)
    assert.match(component, /aria-labelledby="equipment-lightbox-title"/)
    assert.match(component, /<h2 id="equipment-lightbox-title">\{\{ activeLightboxItem\.title \}\}<\/h2>/)
    assert.match(component, /:src="activeLightboxItem\.image"/)
    assert.match(component, /:alt="activeLightboxItem\.title"/)
    assert.match(component, /:title="activeLightboxItem\.title"/)
  })

  it('provides Chinese-labelled close and cyclic full-list navigation controls', () => {
    assert.match(component, /const lightboxItems = computed\(\(\) => props\.items\)/)
    assert.match(component, /aria-label="关闭大图"/)
    assert.match(component, /aria-label="上一张设备图片"/)
    assert.match(component, /aria-label="下一张设备图片"/)
    assert.match(component, /function showAdjacentImage\(direction\)/)
    assert.match(component, /lightboxItems\.value\.length/)
    assert.match(component, /% lightboxItems\.value\.length/)
  })

  it('handles escape, arrow keys, backdrop clicks, and touch swipes', () => {
    assert.match(component, /function handleLightboxKeydown\(event\)/)
    assert.match(component, /event\.key === 'Escape'/)
    assert.match(component, /event\.key === 'ArrowLeft'/)
    assert.match(component, /event\.key === 'ArrowRight'/)
    assert.match(component, /event\.preventDefault\(\)/)
    assert.match(component, /@click="handleLightboxBackdropClick"/)
    assert.match(component, /@click\.stop/)
    assert.match(component, /const lightboxTouchStartX = ref\(0\)/)
    assert.match(component, /function handleLightboxTouchStart\(event\)/)
    assert.match(component, /function handleLightboxTouchEnd\(event\)/)
    assert.match(component, /Math\.abs\(distance\) < 48/)
  })

  it('locks body scrolling and restores lifecycle state and focus', () => {
    assert.match(component, /const activeLightboxTrigger = ref\(null\)/)
    assert.match(component, /const lightboxCloseButton = ref\(null\)/)
    assert.match(component, /document\.body\.style\.overflow\s*=\s*'hidden'/)
    assert.match(component, /const bodyOverflowBeforeLightbox = ref\(''\)/)
    assert.match(component, /function restoreBodyScrollLock\(\)/)
    assert.match(component, /bodyOverflowBeforeLightbox\.value/)
    assert.match(component, /lightboxCloseButton\.value\?\.focus\(\)/)
    assert.match(component, /const trigger = activeLightboxTrigger\.value[\s\S]*trigger\.focus\(\)/)
    assert.match(component, /onBeforeUnmount\(\(\) => \{[\s\S]*restoreBodyScrollLock\(\)/)
  })

  it('contains tab focus inside the open lightbox', () => {
    assert.match(component, /const lightboxPanel = ref\(null\)/)
    assert.match(component, /function trapLightboxFocus\(event\)/)
    assert.match(component, /event\.key !== 'Tab'/)
    assert.match(component, /event\.shiftKey/)
    assert.match(component, /firstFocusableElement\.focus\(\)/)
    assert.match(component, /lastFocusableElement\.focus\(\)/)
    assert.match(component, /ref="lightboxPanel"/)
  })

  it('keeps the existing page, wheel, touch, keyboard, and lazy-loading contracts', () => {
    assert.match(component, /const pageSize = 6/)
    assert.match(component, /const equipmentPages = computed\(\(\) => \{/)
    assert.match(component, /props\.items\.slice\(index, index \+ pageSize\)/)
    assert.match(component, /@wheel\.capture="handleWheel"/)
    assert.match(component, /@keydown\.left\.prevent="goToPage\(currentPage - 1\)"/)
    assert.match(component, /@keydown\.right\.prevent="goToPage\(currentPage \+ 1\)"/)
    assert.match(component, /@touchstart\.passive="handleTouchStart"/)
    assert.match(component, /@touchend\.passive="handleTouchEnd"/)
    assert.match(component, /translate3d\(-\$\{currentPage \* 100\}%/)
    assert.match(component, /@click="goToPage\(pageIndex\)"/)
    assert.match(component, /setTimeout\(\(\) => \{[\s\S]*wheelLocked\.value = false/)
  })

  it('uses motion-safe transitions and touch-sized controls', () => {
    assert.match(component, /@media \(prefers-reduced-motion: reduce\)/)
    assert.match(component, /\.equipment-lightbox-enter-active[\s\S]*transition: none/)
    assert.match(component, /\.equipment-lightbox-leave-active[\s\S]*transition: none/)
    assert.match(component, /\.equipment-lightbox-close[\s\S]*min-width:\s*44px[\s\S]*min-height:\s*44px/)
    assert.match(component, /\.equipment-lightbox-nav[\s\S]*min-width:\s*44px[\s\S]*min-height:\s*44px/)
  })
})
