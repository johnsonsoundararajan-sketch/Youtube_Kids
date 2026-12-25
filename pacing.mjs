import {decode} from './performance.mjs'
export function speechBounds(buf){
 const n=buf.length/2,levels=[]
 for(let i=0;i<n;i+=441){
 let e=0
 for(let j=i;j<Math.min(n,i+441);j++)e+=buf.readInt16LE(j*2)**2
 levels.push(Math.sqrt(e/441))
 }
 const gate=Math.max(25,Math.max(...levels)*.023)
 const first=levels.findIndex(x=>x>gate),last=levels.findLastIndex(x=>x>gate)
 if(first<0)throw Error('Silent dialogue clip')
 let gap=0,longest=0
 for(let j=first;j<=last;j++){gap=levels[j]>gate?0:gap+1;longest=Math.max(longest,gap)}
 return {lead:first*.02,tail:Math.max(0,n/22050-(last+1)*.02),span:Math.min(n/22050,(last+1)*.02)-first*.02,inside:longest*.02}
}
export function measure(lines,takes,duration){
 let spoken=0,min=0,max=0,prior=0
 const clips=lines.map((l,i)=>{
 const buf=takes[i]?Buffer.from(takes[i].pcm,'base64'):Buffer.from(decode(l.ref??i).buffer)
 const q=speechBounds(buf),seconds=buf.length/44100
 const hold=/Drink|Eat|Walk|Approach|Sit|Pick up|Laugh/.test(l.physical||l.action)||/[?!]/.test(l.text)
 const least=Math.ceil(seconds*30)+4,most=least+Math.max(0,Math.floor((Math.min(1.72,hold?1.42:.86)-q.lead-prior-.16)*30))
 prior=q.tail
 spoken+=q.span;min+=least;max+=most
 return {...q,seconds,least,most,weight:hold?2:1}
 })
 const coverage=spoken/duration
 return {clips,spoken,coverage,min,max,fit:coverage>=.75&&coverage<=.90&&min<=duration*30&&max>=duration*30}
}
export function schedule(plan,takes){
 const m=measure(plan.lines,takes,plan.duration)
 if(!m.fit)throw Error('Dialogue covers '+Math.round(m.coverage*100)+'% of '+plan.duration+'s. Revise this story for about '+Math.round(plan.duration*.83)+' seconds of speech. No padding applied.')
 const size=m.clips.map(c=>c.least)
 for(let n=m.min;n<plan.duration*30;n++){
 let best=-1,score=Infinity
 m.clips.forEach((c,i)=>{const cost=(size[i]-c.least)/c.weight;if(size[i]<c.most&&cost<score){score=cost;best=i}})
 if(best<0)throw Error('Unallocated story time')
 size[best]++
 }
 let frame=0,gap=0,last=0
 plan.lines.forEach((l,i)=>{
 const c=m.clips[i]
 l.start=frame/30;l.frames=size[i];l.duration=size[i]/30;l.offset=2/30;l.audioSeconds=c.seconds;l.speechSeconds=c.span
 gap=Math.max(gap,c.inside,l.start+l.offset+c.lead-last);last=l.start+l.offset+c.seconds-c.tail
 frame+=l.frames
 })
 gap=Math.max(gap,plan.duration-last)
 if(gap>2||frame!==plan.duration*30)throw Error('Unmotivated pause or incomplete timing')
 plan.pacing={spokenSeconds:m.spoken,coverage:m.coverage,maxSilence:gap}
}

export function automaticDuration(lines,takes,requested){
 const m=measure(lines,takes,requested)
 const lo=Math.max(1,Math.ceil(m.min/30),Math.ceil(m.spoken/.9-1e-8))
 const hi=Math.min(600,Math.floor(m.max/30),Math.floor(m.spoken/.75+1e-8))
 const options=[]
 for(let n=lo;n<=hi;n++)options.push(n)
 for(const duration of options.sort((a,b)=>Math.abs(a-m.spoken/.83)-Math.abs(b-m.spoken/.83))){
 try{
 schedule({duration,lines:lines.map(l=>({...l}))},takes)
 return duration
 }catch(e){if(!/Dialogue covers|Unmotivated pause/.test(e.message))throw e}
 }
 return null
}
