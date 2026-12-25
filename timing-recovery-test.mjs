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
 for(const [n,prev] of [...choices])if(n+spans[i]<=3730)choices.set(n+spans[i],[...prev,l])
}
const lines=choices.get(3730)
assert.ok(lines)
const input={lines,duration:60,cast:[0,2,3],language:'Tamil',category:'Comedy'}
const m=measure(lines,lines.map(take),60)
assert.ok(!m.fit)
const extra=expansion(input,m)
console.log('before',m.spoken,extra.count)
const result=process.argv.includes('live')?await rewrite(input,m,extra):all.slice(17,27)
await cacheVoices(result)
const full=[...lines.slice(0,extra.at),...result,...lines.slice(extra.at)]
const selected=fitPairs(full,full.map(take),60,{at:extra.at,count:result.length})
const final=full.filter((_,i)=>!selected||selected.has(i))
const plan={lines:final,duration:60}
console.log('after',measure(final,final.map(take),60).spoken)
schedule(plan,final.map(take))
assert.equal(final.at(-1),lines.at(-1))
assert.equal(final.reduce((s,l)=>s+l.frames,0),1800)
console.log(plan.pacing)
