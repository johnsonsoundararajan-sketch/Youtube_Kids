import {automatic} from './automatic.mjs'
import {jobs,prepare} from './production.mjs'
import {readVoice} from './local-batch.mjs'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const long=process.argv.includes('long')
const lines=fs.readFileSync('episode-ta.txt','utf8').split('---')[+long].trim().split(/\r?\n/).map((s,i)=>({actor:+s[0],text:s.slice(2),action:'Auto',expression:'Auto',shot:'Auto'}))
const spec={cast:[0,2,3],lines,language:'Tamil',engine:'piper',duration:long?120:30,category:'Comedy',vertical:false,place:'Auto'}
if(process.argv.includes('preview')){
 const takes=lines.map(l=>({...l,pcm:readVoice(l.actor,l.text).toString('base64'),source:'Piper ValluvarNeural'}))
 const plan=prepare({...spec,lines:lines.map(l=>({...l,shot:'Two shot'})),takes})
 console.log(plan.id,plan.pacing)
 execFileSync(process.execPath,['cinema-preview.mjs',plan.id],{stdio:'inherit'})
}else{
 const {id}=automatic(spec)
 const j=jobs.get(id)
 console.log(id)
 let last
 while(!j.error&&j.progress!==100){
 if(j.stage+j.detail!==last){last=j.stage+j.detail;console.log(last,j.framesDone)}
 await new Promise(r=>setTimeout(r,2000))
 }
 if(j.error)throw Error(j.error)
 if(j.plan.lines.some(l=>l.location!==(long?'Coffee shop':'Tea shop')))throw Error('Setting changed');console.log(j.plan.pacing,j.filename)
}
