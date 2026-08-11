import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import equipmentData from './equipmentData.js'

const frontendRoot = path.resolve(import.meta.dirname, '../..')
const publicRoot = path.join(frontendRoot, 'public')
const sourceRoot = path.resolve(frontendRoot, '..', '电缆素材照片', '生产设备图片')
const componentPath = path.join(frontendRoot, 'src', 'components', 'ProductionEquipment.vue')
const pythonPath = 'C:\\Users\\Administrator\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe'

const sourceById = new Map([
  ['frame-stranding', '框式绞线机组.jpg'],
  ['copper-drawing', '连拉连退铜大拉.png'],
  ['aluminum-drawing', '高速滑动式铝大拉.jpg'],
  ['tubular-strander', '管绞机.png'],
  ['disc-strander', '盘框式统线机.png'],
  ['ccv-line', '0+3干法交联生产线.jpg'],
  ['crosslink-cleanroom', '交联净化房.jpg'],
  ['cable-forming', '成缆机.jpg'],
  ['steel-armoring', '钢丝铠装机.png'],
  ['ultraviolet-crosslink', 'ULV-型辐照交联设备.png'],
  ['plastic-extruder', '塑料挤出机.png'],
  ['automatic-palletizer', '自动打盘机.jpg'],
])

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

function sourcePathFor(id) {
  return path.join(sourceRoot, sourceById.get(id))
}

function targetPathFor(item) {
  const relativePath = item.image.replace(/^\//, '')
  return path.join(publicRoot, relativePath || '__missing-equipment-image__')
}

describe('production equipment image contract', () => {
  it('defines all twelve equipment images as unique id-based WebP paths', () => {
    assert.equal(equipmentData.length, 12)
    assert.deepEqual(
      equipmentData.map((item) => item.id),
      [...sourceById.keys()],
    )

    const imagePaths = equipmentData.map((item) => item.image)
    assert.equal(new Set(imagePaths).size, equipmentData.length)
    for (const item of equipmentData) {
      assert.equal(item.image, `/cable-assets/equipment/${item.id}.webp`)
    }
  })

  it('provides decodable WebP assets with bounded dimensions and preserved alpha', () => {
    const sourceFiles = equipmentData.map((item) => sourcePathFor(item.id))
    const targetFiles = equipmentData.map(targetPathFor)
    const missingSourceFiles = sourceFiles.filter((filename) => !existsSync(filename))
    const missingTargetFiles = targetFiles.filter((filename) => !existsSync(filename))

    assert.deepEqual(missingSourceFiles, [], 'a configured source image is missing')
    assert.deepEqual(missingTargetFiles, [], 'a configured optimized image is missing')

    const inspection = spawnSync(
      pythonPath,
      ['-c', inspectImagesScript, ...equipmentData.flatMap((item, index) => [sourceFiles[index], targetFiles[index]])],
      { encoding: 'utf8', windowsHide: true },
    )
    assert.equal(inspection.status, 0, inspection.stderr || 'Pillow image inspection failed')

    const inspectedImages = JSON.parse(inspection.stdout)
    assert.equal(inspectedImages.length, equipmentData.length)
    for (const [index, image] of inspectedImages.entries()) {
      assert.equal(image.format, 'WEBP', `asset ${equipmentData[index].id} is not WebP`)
      assert.ok(['RGB', 'RGBA'].includes(image.mode), `asset ${equipmentData[index].id} has mode ${image.mode}`)
      assert.ok(Math.max(...image.size) <= 1600, `asset ${equipmentData[index].id} exceeds 1600px`)
      if (image.source_has_alpha) assert.equal(image.target_has_alpha, true, `asset ${equipmentData[index].id} lost alpha`)
    }
  })

  it('keeps the optimized asset set substantially smaller than the read-only source set', () => {
    const missingTargetFiles = equipmentData.map(targetPathFor).filter((filename) => !existsSync(filename))
    assert.deepEqual(missingTargetFiles, [], 'a configured optimized image is missing')

    const sourceBytes = equipmentData.reduce((total, item) => total + statSync(sourcePathFor(item.id)).size, 0)
    const optimizedBytes = equipmentData.reduce((total, item) => total + statSync(targetPathFor(item)).size, 0)

    assert.ok(
      optimizedBytes < sourceBytes * 0.6,
      `optimized assets should be below 60% of source size (${optimizedBytes} < ${sourceBytes * 0.6})`,
    )
  })

  it('continues to use each equipment title as alt text and lazy-loads images', () => {
    const component = readFileSync(componentPath, 'utf8')

    assert.match(component, /<img\s+v-if="item\.image"\s+:src="item\.image"\s+:alt="item\.title"\s+loading="lazy">/)
    assert.match(component, /const pageSize = 6/)
  })
})
