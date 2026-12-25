import {align} from './alignment.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import script from './recorded.json' with {type:'json'}
const rate=22050
export function decode(file){
 const locked=['6d1c9fcda089d0fe94f96974d6f05055b9c27cf04724e5c46e8be2b17ce92e62','','732dbde875cb8c180aeed9ba26cbffff5c335fe5ad335fa87c870fcdd8e42354']
 if(locked[file]&&createHash('sha256').update(fs.readFileSync('takes/'+file+'.wav')).digest('hex')!==locked[file])throw Error('John recording changed. Restore the approved file.')
 const b=execFileSync('ffmpeg',['-v','error','-i','takes/'+file+'.wav','-ac','1','-ar','22050','-f','s16le','pipe:1'])
 return new Int16Array(b.buffer,b.byteOffset,b.length/2)
}
function bind(plan,l,data,laugh=false){
 const analysis=align(data,l.text,laugh)
 const start=l.start+(l.offset||0)
 const first=Math.round(start*30)
 const {segments,cues,peak,startMs,endMs}=analysis
 Object.assign(l,{segments,startMs,endMs,alignment:'estimated IPA and acoustic DP',generation:plan.id})
 for(const [j,c] of cues.entries()){
 if(c.key==='rest')continue
 if(first+j>=plan.timeline.length||plan.timeline[first+j])throw Error('Overlapping or out-of-range cues')
 plan.timeline[first+j]={actor:l.actor,...c}
 }
 // Preserve V2 gain independently from the 10 ms alignment window.
 const levels=[]
 for(let i=0;i<data.length;i+=735){
 let energy=0
 for(let k=i;k<Math.min(i+735,data.length);k++)energy+=data[k]**2
 levels.push(Math.sqrt(energy/735))
 }
 return levels.sort((a,b)=>b-a)[Math.floor(levels.length*.1)]
}
export function validate(plan){
 let movement=0
 for(const [n,c] of plan.timeline.entries()){
 if(!c)continue
 const t=n/30
 const owner=[...plan.lines,plan.reaction].filter(Boolean).find(l=>l.actor===c.actor&&t>=l.start+(l.offset||0)+l.startMs/1000-.04&&t<=l.start+(l.offset||0)+l.endMs/1000+.04)
 if(!owner||owner.generation!==plan.id||!plan.cast.includes(c.actor)||!Number.isFinite(c.energy))throw Error('Invalid facial cue '+n)
 movement++
 }
 for(const l of plan.lines){
 const keys=plan.timeline.slice(Math.round(l.start*30),Math.round((l.start+l.duration)*30)).filter(c=>c?.actor===l.actor)
 if(!keys.length||keys.length>12&&new Set(keys.map(c=>c.energy)).size<2)throw Error('Missing or static speech track')
 }
 plan.validation={movement,frames:plan.timeline.length,alignment:'estimated',speakerCheck:true}
}
export function score(plan,takes){
 const duration=plan.duration||10
 plan.timeline=Array(duration*30).fill(null);delete plan.reaction
 const mix=new Int16Array(rate*duration)
 const demo=plan.demo&&plan.lines.every((l,i)=>l.text===script[i]&&l.actor===i%2&&!takes?.[i])
 const johnLocked=demo&&[0,2].every(i=>plan.lines[i].actor===0&&plan.lines[i].text===script[i])
 function place(data,start,gain=1){
 for(let n=0;n<data.length;n++){
 const k=Math.round(rate*start)+n
 const fade=Math.min(1,n/170,(data.length-n)/240)
 mix[k]=Math.max(-32767,Math.min(32767,mix[k]+data[n]*gain*fade))
 }
 }
 for(const [i,l] of plan.lines.entries()){
 const take=johnLocked&&i!==1?null:takes?.[i]
 let data
 if(take){
 if(take.actor!==l.actor||take.text!==l.text||typeof take.pcm!=='string')throw Error('Recording no longer matches line '+(i+1))
 const buf=Buffer.from(take.pcm,'base64')
 data=new Int16Array(buf.buffer,buf.byteOffset,Math.floor(buf.length/2))
 }else if(l.text===script[l.ref]&&l.actor===l.ref%2)data=decode(l.ref)
 else throw Error('Add a recording for line '+(i+1)+'. Synthetic fallback is disabled.')
 if(data.length<2205||data.length>rate*(l.duration-l.offset+.0001))throw Error('Line '+(i+1)+' must fit '+(l.duration-.12).toFixed(2)+' seconds.')

 l.offset??=.1
 const peak=bind(plan,l,data)
 Object.assign(l,{voice:take?(take.source||'upload'):'reference '+l.ref,sfx:null})
 place(data,l.start+l.offset,Math.min(8,5700/peak))
 }
 if(demo){
 const laugh=decode('laugh')
 plan.reaction={start:8.56,actor:1,text:'laugh'};bind(plan,plan.reaction,laugh,true)
 place(laugh,8.56,.75)
 }
 validate(plan);return Buffer.from(mix.buffer)
}

