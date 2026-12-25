import {chromium} from 'playwright'
import {align} from './alignment.mjs'
import {score,validate} from './performance.mjs'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage()
await p.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
const lines=['ஏங்க உங்களுக்கு boyfriend யாரும் இல்லல்ல','I am single','அப்போ டபுள் சாக்கிற வேண்டியதுதான்'].map((text,i)=>({text,actor:i%2,shot:'Two shot',action:'Reveal',expression:i===1?'surprise':'smile',start:[0,3.4,5.7][i],duration:[3.4,2.3,4.3][i]}))
const takes=lines.map((l,i)=>({...l,pcm:execFileSync('ffmpeg',['-v','error','-i','takes/'+['ask','1','2'][i]+'.wav','-ar','22050','-ac','1','-f','s16le','pipe:1']).toString('base64')}))
const base={id:randomUUID(),place:'Room',cast:[0,1],lines}
score(base,takes)
assert.equal(new Set(lines[0].segments.map(s=>s.lang)).size,2)
const stale=structuredClone(base);stale.id=randomUUID()
assert.throws(()=>validate(stale))
const pause=align(new Int16Array(Buffer.concat([Buffer.from(takes[0].pcm,'base64'),Buffer.alloc(22050),Buffer.from(takes[1].pcm,'base64')]).buffer.slice(0)),'ஏங்க உங்களுக்கு boyfriend யாரும் இல்லல்ல I am single')
const mid=Math.round((Buffer.from(takes[0].pcm,'base64').length/44100+.25)*30)
assert.equal(pause.cues[mid].key,'rest')
for(let id=0;id<6;id++){
 const j=structuredClone(base)
 j.study=id
 const map=[id,(id+1)%6]
 j.cast=map
 for(const l of j.lines)l.actor=map[l.actor]
 for(const c of j.timeline)if(c)c.actor=map[c.actor]
 validate(j)
 await p.evaluate(async job=>{window.r=await window.setup(job)},j)
 for(const [i,t] of [.35,.72,1.2,4.54,7.15].entries()){
 const data=await p.evaluate(t=>window.r.setTime(t),t)
 fs.writeFileSync('renders/alt-'+(id*5+i)+'.jpg',Buffer.from(data,'base64'))
 }
 await p.evaluate(()=>window.r.dispose())
}
base.vertical=true
await p.evaluate(async job=>{window.r=await window.setup(job)},base)
fs.writeFileSync('renders/portrait.jpg',Buffer.from(await p.evaluate(()=>window.r.setTime(4.54)),'base64'))
execFileSync('ffmpeg',['-y','-v','error','-i','renders/alt-%d.jpg','-vf','scale=160:160,tile=5x6','-frames:v','1','speech-check.jpg'])
console.log('PASS mixed script, silence, stale ID rejection, portrait, 30 sampled frames')
}finally{await browser.close()}
