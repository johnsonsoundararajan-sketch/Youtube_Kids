import fs from 'node:fs'
import assert from 'node:assert/strict'
import {measure,schedule} from './pacing.mjs'
import {fitPairs} from './automatic.mjs'
import {expansion,rewrite} from './reflow.mjs'
import {readVoice,cacheVoices} from './local-batch.mjs'
const all=fs.readFileSync('episode-ta.txt','utf8').split('---')[1].trim().split(/\r?\n/).map(l=>({actor:+l[0],text:l.slice(2),action:'Auto'}))
const take=l=>({pcm:readVoice(l.actor,l.text).toString('base64')})
const spans=all.map(l=>Math.round(measure([l],[take(l)],60).spoken*100))
const choices=new Map([[0,[]]])
for(const [i,l] of all.slice(0,17).entries()){
 for(const [n,prev] of [...choices])if(n+spans[i]<=1340)choices.set(n+spans[i],[...prev,l])
}
const lines=choices.get(1340)
assert.ok(lines)
const input={lines,duration:10,cast:[0,2,3],language:'Tamil',category:'Comedy'}
const m=measure(lines,lines.map(take),10)
assert.ok(!m.fit)

import {automaticDuration} from './pacing.mjs'
import {jobs} from './production.mjs'
import {automatic} from './automatic.mjs'
console.log('Measured',m.spoken,'fallback',automaticDuration(lines,lines.map(take),10))
const {id}=automatic({...input,autoWrite:process.argv.includes('ai'),engine:'piper',place:'Coffee shop',vertical:false})
console.log(id)
const job=jobs.get(id)
while(!job.error&&job.progress!==100)await new Promise(r=>setTimeout(r,1000))
if(job.error)throw Error(job.error)
console.log(job.plan.duration,job.plan.pacing)
assert.ok(job.plan.pacing.coverage>=.75&&job.plan.pacing.coverage<=.9)
