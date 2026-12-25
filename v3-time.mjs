import {lessons} from './lessons.mjs'
import {cacheVoices,readVoice} from './local-batch.mjs'
import {measure} from './pacing.mjs'
for(const k of ['flight','bridge','web']){
const lines=lessons[k].map(([,text])=>({actor:7,text}))
await cacheVoices(lines,()=>{})
const m=measure(lines,lines.map(l=>({pcm:readVoice(7,l.text).toString('base64')})),30)
console.log(k,m.spoken,m.min,m.max,m.fit,m.clips.map(c=>c.span.toFixed(1)))
}