import fs from 'node:fs'
import assert from 'node:assert/strict'
import {measure,schedule} from './pacing.mjs'
import {unique} from './reflow.mjs'
const dir='renders/'+process.argv[2]+'/'
const {lines}=JSON.parse(fs.readFileSync(dir+'manifest.json'))
const takes=lines.map((l,i)=>({pcm:fs.readFileSync(dir+'voice-'+i+'.pcm').toString('base64')}))
assert.ok(unique(lines))
assert.ok(!unique([lines[0],lines[0]]))
assert.throws(()=>schedule({duration:90,lines:lines.slice(0,5)},takes),/No padding/)
assert.throws(()=>schedule({duration:10,lines},takes),/No padding/)
for(const duration of [10,15,30,37,45,60,90,120]){
 let found=false
 for(let n=1;n<=lines.length&&!found;n++){
 for(let i=0;i+n<=lines.length;i++){
 const plan={duration,lines:structuredClone(lines.slice(i,i+n))}
 const clips=takes.slice(i,i+n)
 if(!measure(plan.lines,clips,duration).fit)continue
 schedule(plan,clips)
 assert.equal(plan.lines.reduce((a,l)=>a+l.frames,0),duration*30)
 assert.ok(plan.pacing.maxSilence<=2)
 console.log(duration,n,plan.pacing.coverage.toFixed(3))
 found=true
 break
 }
 }
 assert.ok(found,'No matching excerpt for '+duration)
}
