import assert from 'node:assert/strict'
import {repairAlternatives} from './episodes.mjs'
const rows=[['நிறம்','Colour','என்ன நிறம்?','What colour?','red or blue','puzzle'],['நிறம்','Colour','சிவப்பு','Red','red or blue','comparison']]
await assert.rejects(repairAlternatives(structuredClone(rows),'',async()=>({})),/Line 2/)
const ok={ta:'சிவப்பு அல்லது நீலம்',en:'Red or blue'}
let calls=0
await repairAlternatives(rows,'',async()=>{calls++;return ok})
assert.equal(calls,1)
rows[1][2]='சிவப்பு'
await repairAlternatives(rows,'Tamil',async()=>({...ok,en:'wrong'}))
assert.equal(rows[1][3],ok.en)
assert.equal(rows[1][2],ok.ta)
console.log('Passed correction, unresolved conflict, opening question and language isolation')
