import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const componentPath = fileURLToPath(new URL('./HonorsPage.vue', import.meta.url))

test('technical strength carousel consumes shared CMS achievements', () => {
  const source = readFileSync(componentPath, 'utf8')

  assert.match(source, /siteContent\.content\.technicalAchievements/)
  assert.match(source, /filteredTechnicalAchievements/)
  assert.match(source, /v-for="\(item, index\) in filteredTechnicalAchievements"/)
  assert.match(source, /aria-setsize="filteredTechnicalAchievements\.length"/)
  assert.match(source, /getImageRatio/)
  assert.match(source, /applyNaturalImageRatio/)
  assert.match(source, /@load="syncImageRatio\(\$event, item\)"/)
  assert.match(source, /object-fit:\s*contain/)
  assert.doesNotMatch(source, /technologyGallery/)
})
