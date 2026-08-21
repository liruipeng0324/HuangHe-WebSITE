const lineIcon = (paths) => Object.freeze({
  viewBox: '0 0 32 32',
  paths: Object.freeze(paths),
})

export const applicationScenarioKeys = Object.freeze([
  'power-transmission-projects',
  'building-distribution',
  'industrial-control',
  'overhead-transmission',
  'fire-special-use',
  'new-energy-application',
])

export const applicationScenarioPresentation = Object.freeze({
  'power-transmission-projects': Object.freeze({
    image: '/cable-assets/application-scenarios/01-power-transmission.png',
    objectPosition: '55% center',
    icon: lineIcon([
      'M16 3 8.5 16h5.3L12 29l11.5-16h-6.2L19 3h-3Z',
    ]),
  }),
  'building-distribution': Object.freeze({
    image: '/cable-assets/application-scenarios/02-building-distribution.png',
    objectPosition: '46% center',
    icon: lineIcon([
      'M6 28V9.5L16 4l10 5.5V28',
      'M11 28V17h10v11',
      'M12 11h.01M16 11h.01M20 11h.01M12 14h.01M20 14h.01',
    ]),
  }),
  'industrial-control': Object.freeze({
    image: '/cable-assets/application-scenarios/03-industrial-control.png',
    objectPosition: '52% center',
    icon: lineIcon([
      'M7 8h18v16H7z',
      'M11 12h10M11 16h4M19 16h2M11 20h10',
      'M4 12H7M4 20H7M25 12h3M25 20h3',
    ]),
  }),
  'overhead-transmission': Object.freeze({
    image: '/cable-assets/application-scenarios/04-overhead-transmission.png',
    objectPosition: '60% center',
    icon: lineIcon([
      'M16 5v22M10 27h12M9 9h14M7 14h18M5 20h22',
      'M9 9 5 20M23 9l4 11M7 14l-3 6M25 14l3 6',
    ]),
  }),
  'fire-special-use': Object.freeze({
    image: '/cable-assets/application-scenarios/05-fire-special-use.png',
    objectPosition: '58% center',
    icon: lineIcon([
      'M16 28c5 0 8-3.1 8-7.4 0-3.1-1.8-5.8-5.2-8.7.1 3-1 4.8-2.6 5.8.3-4.2-1.8-7.7-5.6-11.7.3 5.1-4.2 7.9-4.2 13.4C6.4 24.2 10.4 28 16 28Z',
      'M13.3 23.8c0-1.7 1-3.1 2.8-4.7 1.6 1.4 2.5 2.9 2.5 4.7',
    ]),
  }),
  'new-energy-application': Object.freeze({
    image: '/cable-assets/application-scenarios/06-new-energy-application.png',
    objectPosition: '54% center',
    icon: lineIcon([
      'M16 5v3M16 24v3M5 16h3M24 16h3M8.2 8.2l2.1 2.1M21.7 21.7l2.1 2.1M23.8 8.2l-2.1 2.1M10.3 21.7l-2.1 2.1',
      'M16 21.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z',
    ]),
  }),
})

function textOrFallback(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

export function adaptApplicationScenario(scenario) {
  const record = scenario && typeof scenario === 'object' ? scenario : {}
  const key = textOrFallback(record.key, '')
  const presentation = applicationScenarioPresentation[key]
  if (!key || !presentation) return null

  return {
    ...record,
    key,
    index: applicationScenarioKeys.indexOf(key) + 1,
    title: textOrFallback(record.title, '应用场景'),
    englishTitle: textOrFallback(record.englishTitle, 'Application Scenario'),
    description: textOrFallback(record.description, '查看对应产品目录。'),
    accentLabel: textOrFallback(record.accentLabel, '工程应用'),
    image: presentation.image,
    objectPosition: presentation.objectPosition,
    icon: presentation.icon,
  }
}
