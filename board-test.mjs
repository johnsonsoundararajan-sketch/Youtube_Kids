import fs from 'node:fs'
const origin='http://127.0.0.1:' + (process.env.PORT||4183)+''
async function api(path,b,retries=6){const r=await fetch(origin+path,b?{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(b)}:{}).catch(async e=>{if(b||!retries)throw e;await new Promise(r=>setTimeout(r,1500));return {json:()=>api(path,b,retries-1)}});const o=await r.json();if(o.error)throw Error(String(o.error).slice(0,200));return o}
for(const key of process.argv.slice(2)){
const vertical=key==='triangle',duration=vertical?15:30,topic=({flight:'Why does an airplane fly?',bridge:'Can four people cross a bridge in 17 minutes?',web:'How does the Internet work?'})[key]|| (vertical?'Triangle area':'Why is the sky blue?')
const config={duration,vertical,topic,language:'Tamil',cast:[Number(process.env.PRESENTER||0)],category:vertical?'Mathematics':'Science',engine:'piper',place:'Room',explain:{theme:vertical?'Green':'Warm',topic}}
const lines=await api('/lesson',config)
const {id}=await api('/automatic',{...config,lines})
console.log(id);fs.writeFileSync('rig-check/'+key+'-pending.txt',id)
let stage=''
while(true){const j=await api('/jobs/'+id);if(stage!==j.stage){console.log(j.stage,j.detail);stage=j.stage}if(j.progress===100)break;await new Promise(r=>setTimeout(r,2000))}
const {plan}=await api('/review',{id});if(plan.duration!==duration)throw Error('Unexpected duration');console.log(plan.duration,plan.pacing);fs.writeFileSync('rig-check/'+key+'.txt',id)
}