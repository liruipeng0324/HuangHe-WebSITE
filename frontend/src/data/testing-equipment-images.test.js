import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import testingEquipmentData from './testingEquipmentData.js'

const frontendRoot = path.resolve(import.meta.dirname, '../..')
const repoRoot = path.resolve(frontendRoot, '..')
const publicRoot = path.join(frontendRoot, 'public')
const sourceRoot = path.join(repoRoot, '电缆素材照片', '检测设备图片')
const assetRoot = path.join(publicRoot, 'cable-assets', 'testing-equipment')
const componentPath = path.join(frontendRoot, 'src', 'components', 'ProductionEquipment.vue')
const pythonPath = 'C:\\Users\\Administrator\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe'

const expectedItems = [
  { id: 'partial-discharge-resonance', code: 'T-01', title: '串联谐振局放试验系统', source: '串联谐振局放试验系.jpg' },
  { id: 'vibration-test-system', code: 'T-02', title: '串联消振试验系统', source: '串联消振试验系统.jpg' },
  { id: 'low-temperature-brittleness', code: 'T-03', title: '低温脆化测试仪', source: '低温脆化测试仪.jpg' },
  { id: 'high-voltage-test-bench', code: 'T-04', title: '高压试验台', source: '高压试验台.png' },
  { id: 'tensile-testing-machine', code: 'T-05', title: '拉力机', source: '拉力机.jpg' },
  { id: 'slice-projector', code: 'T-06', title: '切片投影仪', source: '切片投影仪.jpg' },
  { id: 'digital-bridge', code: 'T-07', title: '数字电桥', source: '数字电桥.jpg' },
  { id: 'insulation-resistance-tester', code: 'T-08', title: '绝缘电阻测试仪', source: '绝缘电阻测试仪.jpg' },
  { id: 'aging-test-chamber', code: 'T-09', title: '老化试验箱', source: '老化试验箱.png' },
]

const inspectImagesScript = `
from PIL import Image
import json
import sys

results = []
filenames = sys.argv[1:]
for index in range(0, len(filenames), 2):
    source_filename = filenames[index]
    target_filename = filenames[index + 1]
    with Image.open(source_filename) as source:
        source.load()
        source_has_alpha = False
        if 'A' in source.getbands():
            source_has_alpha = source.getchannel('A').getextrema()[0] < 255
        elif 'transparency' in source.info:
            source_has_alpha = source.convert('RGBA').getchannel('A').getextrema()[0] < 255
    with Image.open(target_filename) as target:
        target.load()
        results.append({
            'format': target.format,
            'mode': target.mode,
            'size': list(target.size),
            'source_has_alpha': source_has_alpha,
            'target_has_alpha': 'A' in target.getbands(),
        })

print(json.dumps(results))
`

function sourcePathFor(item) {
  return path.join(sourceRoot, item.source)
}

function targetPathFor(item) {
  return path.join(assetRoot, `${item.id}.webp`)
}

function assertUnique(values, label) {
  assert.equal(new Set(values).size, values.length, `${label} must be unique`)
}

describe('testing equipment image contract', () => {
  it('defines the exact nine items in the requested order and maps each to one WebP path', () => {
    assert.deepEqual(
      testingEquipmentData.map(({ id, code, title }) => ({ id, code, title })),
      expectedItems.map(({ id, code, title }) => ({ id, code, title })),
    )
    assertUnique(testingEquipmentData.map(({ id }) => id), 'equipment ids')
    assertUnique(testingEquipmentData.map(({ code }) => code), 'equipment codes')
    assertUnique(expectedItems.map(({ source }) => source), 'source filenames')

    const imagePaths = testingEquipmentData.map(({ image }) => image)
    assertUnique(imagePaths, 'image paths')
    for (const item of expectedItems) {
      assert.equal(
        testingEquipmentData.find(({ id }) => id === item.id)?.image,
        `/cable-assets/testing-equipment/${item.id}.webp`,
      )
    }
  })

  it('provides exactly nine existing, decodable WebP assets with bounded dimensions and preserved alpha', () => {
    assert.deepEqual(
      existsSync(assetRoot)
        ? readdirSync(assetRoot).filter((filename) => filename.endsWith('.webp')).sort()
        : [],
      expectedItems.map(({ id }) => `${id}.webp`).sort(),
    )

    const sourceFiles = expectedItems.map(sourcePathFor)
    const targetFiles = expectedItems.map(targetPathFor)
    assert.deepEqual(sourceFiles.filter((filename) => !existsSync(filename)), [], 'a configured source image is missing')
    assert.deepEqual(targetFiles.filter((filename) => !existsSync(filename)), [], 'a configured WebP image is missing')

    const inspection = spawnSync(
      pythonPath,
      ['-c', inspectImagesScript, ...expectedItems.flatMap((_, index) => [sourceFiles[index], targetFiles[index]])],
      { encoding: 'utf8', windowsHide: true },
    )
    assert.equal(inspection.status, 0, inspection.stderr || 'Pillow image inspection failed')

    const inspectedImages = JSON.parse(inspection.stdout)
    assert.equal(inspectedImages.length, expectedItems.length)
    for (const [index, image] of inspectedImages.entries()) {
      assert.equal(image.format, 'WEBP', `asset ${expectedItems[index].id} is not WebP`)
      assert.ok(['RGB', 'RGBA'].includes(image.mode), `asset ${expectedItems[index].id} has mode ${image.mode}`)
      assert.ok(Math.max(...image.size) <= 1600, `asset ${expectedItems[index].id} exceeds 1600px`)
      if (image.source_has_alpha) {
        assert.equal(image.target_has_alpha, true, `asset ${expectedItems[index].id} lost alpha`)
      }
    }
  })

  it('keeps the optimized WebP total below sixty percent of the source total', () => {
    const sourceFiles = expectedItems.map(sourcePathFor)
    const targetFiles = expectedItems.map(targetPathFor)
    assert.deepEqual(targetFiles.filter((filename) => !existsSync(filename)), [], 'a configured WebP image is missing')

    const sourceBytes = sourceFiles.reduce((total, filename) => total + statSync(filename).size, 0)
    const optimizedBytes = targetFiles.reduce((total, filename) => total + statSync(filename).size, 0)
    assert.ok(
      optimizedBytes < sourceBytes * 0.6,
      `optimized assets should be below 60% of source size (${optimizedBytes} < ${sourceBytes * 0.6})`,
    )
  })

  it('keeps the shared equipment component title-alt, lazy-loading, and six-item page contract', () => {
    const component = readFileSync(componentPath, 'utf8')

    assert.match(component, /<img\s+v-if="item\.image"\s+:src="item\.image"\s+:alt="item\.title"\s+loading="lazy">/)
    assert.match(component, /const pageSize = 6/)
  })
})
