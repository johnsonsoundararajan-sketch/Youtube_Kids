// Canonical built-in educational element registry, layouts, expressions, and scene validation.

export const EXPRESSIONS = [
 'Neutral',
 'Curious',
 'Surprised',
 'Excited',
 'Thoughtful',
 'Friendly',
 'Explaining',
 'Questioning',
 'Conclusion'
]

export const LAYOUTS = [
 'side_by_side',
 'central',
 'step_by_step',
 'timeline',
 'cause_and_effect',
 'scientific_demo',
 'question_and_answer',
 'numerical_comparison',
 'before_and_after',
 'full_board',
 'conclusion_summary'
]

export const ELEMENT_CATEGORIES = {
 space: [
  'sun',
  'earth',
  'moon',
  'mars',
  'planets',
  'stars',
  'asteroid',
  'satellite',
  'rocket',
  'planet_rotation',
  'orbital_path',
  'planetary_axis',
  'day_night',
  'solar_system'
 ],
 science: [
  'gravity',
  'magnetic_field',
  'magnet',
  'atom',
  'molecule',
  'electricity',
  'battery',
  'circuit',
  'light_ray',
  'sound_wave',
  'water_cycle',
  'force_arrow',
  'temperature'
 ],
 technology: [
  'computer',
  'mobile_phone',
  'microchip',
  'robot',
  'ai_network',
  'internet_network',
  'wifi_signal',
  'server',
  'cloud_computing',
  'electric_vehicle'
 ],
 general: [
  'clock',
  'timeline',
  'comparison_chart',
  'progress_bar',
  'number_counter',
  'map',
  'direction_arrow',
  'measurement',
  'math_symbol',
  'question_mark',
  'checkmark',
  'warning_symbol',
  'callout'
 ]
}

export const BUILTIN_ELEMENTS = [
 ...ELEMENT_CATEGORIES.space,
 ...ELEMENT_CATEGORIES.science,
 ...ELEMENT_CATEGORIES.technology,
 ...ELEMENT_CATEGORIES.general
]

// Legacy board types preserved for backward compatibility with existing verified lessons.
export const LEGACY_BOARD_TYPES = [
 'flight', 'web', 'bridge', 'sun', 'spectrum', 'earth', 'scatter', 'wave', 'contrast', 'eye', 'sky',
 'triangle', 'double', 'rectangle', 'equation', 'flow', 'comparison', 'bar', 'line', 'pie',
 'timeline', 'orbit', 'experiment', 'force', 'puzzle', 'solution', 'map', 'highlight'
]

export const ALL_VALID_ELEMENTS = new Set([...BUILTIN_ELEMENTS, ...LEGACY_BOARD_TYPES])

const ALIASES = {
 phone: 'mobile_phone',
 smartphone: 'mobile_phone',
 laptop: 'computer',
 cpu: 'microchip',
 chip: 'microchip',
 ai: 'ai_network',
 neural_network: 'ai_network',
 internet: 'internet_network',
 web_network: 'internet_network',
 wifi: 'wifi_signal',
 cloud: 'cloud_computing',
 ev: 'electric_vehicle',
 electric_car: 'electric_vehicle',
 orbit: 'orbital_path',
 rotation: 'planet_rotation',
 axis: 'planetary_axis',
 day_and_night: 'day_night',
 solar: 'solar_system',
 stars_field: 'stars',
 star: 'stars',
 asteroids: 'asteroid',
 satellites: 'satellite',
 rockets: 'rocket',
 planet: 'planets',
 magnets: 'magnet',
 magnetic: 'magnetic_field',
 atoms: 'atom',
 molecules: 'molecule',
 batteries: 'battery',
 circuits: 'circuit',
 light: 'light_ray',
 light_rays: 'light_ray',
 sound: 'sound_wave',
 sound_waves: 'sound_wave',
 force: 'force_arrow',
 force_arrows: 'force_arrow',
 thermometer: 'temperature',
 temperature_indicator: 'temperature',
 clocks: 'clock',
 animated_clock: 'clock',
 timelines: 'timeline',
 chart: 'comparison_chart',
 progress: 'progress_bar',
 counter: 'number_counter',
 maps: 'map',
 arrow: 'direction_arrow',
 arrows: 'direction_arrow',
 ruler: 'measurement',
 math: 'math_symbol',
 question: 'question_mark',
 check: 'checkmark',
 warning: 'warning_symbol',
 label: 'callout'
}

export function normalizeElementId(raw) {
 const key = String(raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
 return ALIASES[key] || key
}

export function isRegisteredElement(id) {
 return ALL_VALID_ELEMENTS.has(normalizeElementId(id))
}

export function validateElements(elements) {
 const list = Array.isArray(elements) ? elements : [elements]
 const missing = []
 const resolved = []
 for (const item of list) {
  const id = normalizeElementId(typeof item === 'string' ? item : item?.id)
  if (!id || !ALL_VALID_ELEMENTS.has(id)) {
   missing.push(String(typeof item === 'string' ? item : item?.id || '(empty)'))
  } else {
   resolved.push(typeof item === 'string' ? { id } : { ...item, id })
  }
 }
 if (missing.length) {
  const msg = 'Unsupported built-in visual element(s): ' + missing.join(', ')
  console.error('[TripleCircuit:ElementRegistry]', msg)
  throw Error(msg)
 }
 return resolved
}

export function normalizeExpression(raw, fallback = 'Explaining') {
 if (!raw) return fallback
 const s = String(raw).trim().toLowerCase()
 const match = EXPRESSIONS.find(e => e.toLowerCase() === s)
 if (match) return match
 if (/curious|ask|wonder/.test(s)) return 'Curious'
 if (/surpris|wow|shock|amaze/.test(s)) return 'Surprised'
 if (/excit|energe|enthus/.test(s)) return 'Excited'
 if (/thought|ponder|reflect/.test(s)) return 'Thoughtful'
 if (/friend|warm|smile|delight/.test(s)) return 'Friendly'
 if (/question|interrog/.test(s)) return 'Questioning'
 if (/conclu|summar|final|wrap/.test(s)) return 'Conclusion'
 if (/explain|calm|teach/.test(s)) return 'Explaining'
 return 'Neutral'
}

export function inferLayout(scene) {
 const explicit = String(scene?.layout || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
 if (LAYOUTS.includes(explicit)) return explicit
 const els = Array.isArray(scene?.elements) ? scene.elements : []
 const ids = els.map(e => normalizeElementId(e.id || e))
 const expr = normalizeExpression(scene?.expression)
 const type = String(scene?.type || '').toLowerCase()
 if (expr === 'Conclusion' || ids.includes('checkmark')) return 'conclusion_summary'
 if (expr === 'Curious' || expr === 'Questioning' || ids.includes('question_mark')) return 'question_and_answer'
 if (ids.includes('timeline') || type === 'timeline') return 'timeline'
 if (ids.includes('clock') && els.length >= 2 || ids.includes('comparison_chart') || ids.includes('number_counter')) return 'numerical_comparison'
 if (ids.includes('solar_system') || ids.includes('water_cycle') || ids.includes('internet_network')) return 'full_board'
 if (els.length === 2 && (type === 'comparison' || ids[0] !== ids[1])) return 'side_by_side'
 if (els.length >= 3) return 'step_by_step'
 if (ids.some(id => ['gravity', 'magnetic_field', 'circuit', 'light_ray', 'sound_wave', 'atom', 'day_night', 'planet_rotation'].includes(id))) return 'scientific_demo'
 return 'central'
}
