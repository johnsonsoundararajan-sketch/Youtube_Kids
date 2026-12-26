import assert from 'node:assert/strict'
import {BUILTIN_ELEMENTS,registeredElementCatalogue,resolveElementId,inferRelevantElements,validateElements} from './element-registry.mjs'

assert.equal(resolveElementId(' checkmarl '),'checkmark')
assert.equal(resolveElementId('measurment'),'measurement')
assert.equal(resolveElementId('central'),null)
assert.deepEqual(inferRelevantElements('சனி கிரகத்தின் சுழற்சி நேரம்'),['planets'])
assert.deepEqual(inferRelevantElements('செவ்வாய் கிரகத்தில் ஒரு நாள்'),['mars'])
assert.deepEqual(inferRelevantElements('unrelated words only'),[])
for(const group of registeredElementCatalogue())for(const id of group.ids)assert.ok(BUILTIN_ELEMENTS.includes(id))
assert.deepEqual(validateElements([resolveElementId('checkmarl')]).map(element=>element.id),['checkmark'])
console.log('PASS registered element aliases, typo repair, Tamil relevance, and strict final validation')
