import assert from 'node:assert/strict'
import fs from 'node:fs'
import {verifySync} from './verify-sync.mjs'
import {inspectFilm} from './scene-qa.mjs'
const cuts=process.argv.slice(2).map(id=>{
 const dir='renders/'+id+'/'
 const read=name=>JSON.parse(fs.readFileSync(dir+name+'.json'))
 const receipt=read('verified'),plan=read('manifest')
 const file=dir+receipt.filename
 const qa=verifySync(file,fs.readFileSync(dir+'speech.raw'),plan)
 const samples=inspectFilm(file,plan)
 assert.equal(qa.windows.length,plan.lines.length)
 assert.equal(samples.length,plan.lines.length)
 console.log(id,qa.frames,qa.fps,qa.decodedPause,new Set(qa.windows.map(w=>w.lagMs)),new Set(samples.map(s=>s.location)),new Set(samples.map(s=>s.physical)),plan.pacing)
 return {receipt,samples}
})
assert.equal(cuts.length,2)
for(const key of ['id','storyHash','audioHash','digest','directionHash']){
 assert.ok(cuts.every(c=>c.receipt[key]))
 assert.notEqual(cuts[0].receipt[key],cuts[1].receipt[key])
}
const prior=new Set(cuts[0].samples.map(s=>s.signature))
assert.ok(cuts[1].samples.every(s=>s.signature&&!prior.has(s.signature)))
console.log('Distinct stories, directions, audio, MP4s and scene samples')
