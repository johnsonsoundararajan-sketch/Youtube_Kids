import {library} from './facts.mjs'
import {cacheVoices,readVoice} from './local-batch.mjs'
import {measure} from './pacing.mjs'
for(const language of ['Tamil','English']){
const rows=library.map(x=>x[3].map(r=>({actor:7,text:r[language==='Tamil'?2:3]})))
await cacheVoices(rows.flat(),()=>{},language)
for(const [i,ll] of rows.entries())for(const duration of [15,30]){
const lines=ll.slice(0,duration===15?4:8)
const m=measure(lines,lines.map(l=>({pcm:readVoice(7,l.text,language).toString('base64')})),duration)
console.log(language,i,duration,m.spoken.toFixed(1),m.min,m.max,m.fit,m.clips.map(c=>c.span.toFixed(1)).join(','))
}}
