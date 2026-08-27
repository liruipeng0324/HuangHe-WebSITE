function positiveNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

export function getImageRatio(record, fallback = 1) {
  const imageMetaRatio = positiveNumber(record?.imageMeta?.ratio)
  if (imageMetaRatio) return imageMetaRatio

  const legacyRatio = positiveNumber(record?.ratio)
  if (legacyRatio) return legacyRatio

  return positiveNumber(fallback) || 1
}

export function getImageFit(context = 'content') {
  return context === 'background' ? 'cover' : 'contain'
}

export function applyNaturalImageRatio(event, fallback = 1) {
  const image = event?.currentTarget
  const width = positiveNumber(image?.naturalWidth)
  const height = positiveNumber(image?.naturalHeight)
  if (!width || !height) return getImageRatio({}, fallback)
  return Number((width / height).toFixed(4))
}
