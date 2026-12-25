import {instruct,lesson} from './explain.mjs'
import {ensureAssets} from './asset-repair.mjs'
import {bind} from './library.mjs'
import {rewrite,unique,expansion,compression} from './reflow.mjs'
import {measure,automaticDuration} from './pacing.mjs'
import {cacheVoices,readVoice} from './local-batch.mjs'
import {directStory} from './direction.mjs'
import {offline,localName} from './offline.mjs'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {jobs,prepare,render,phase,hash} from './production.mjs'
import {synth,cast as voices} from './neural.mjs'
import script from './recorded.json' with {type:'json'}
import {actions} from './motion.mjs'

export function fitPairs(lines,takes,duration,{at,count}){
 let best=null,cost=Infinity
 for(let keep=count;keep>=2;keep-=2){
 const include=(_,i)=>i<at+keep||i>=at+count
 const trial=measure(lines.filter(include),takes.filter(include),duration)
 const distance=Math.abs(trial.coverage-.83)
 if(trial.fit&&distance<cost){cost=distance;best=new Set(lines.map((_,i)=>i).filter(include))}
 }
 return best?.size===lines.length?null:best
}
function check(j){if(j.cancel)throw Error('Cancelled')}
async function produce(j,input,pass=0,bank=new Map(),added=null){
 const {lines,cast,duration,scene,previous}=input
 if(!Array.isArray(lines)||!lines.length||lines.length>180||!Array.isArray(cast)||cast.some(id=>!Number.isInteger(id)||id<0||(id>5&&id!==7))||!Number.isInteger(duration)||duration<1||duration>600)throw Error('Check duration and script.')
 if(input.language==='Tamil'&&input.autoWrite&&lines.some(l=>!/[\u0b80-\u0bff]/.test(l.text)))throw Error('Tamil stories need Unicode Tamil dialogue.')
 const parent=scene==null?null:jobs.get(previous)
 if(scene!=null&&(!lines[scene]||parent?.progress!==100))throw Error('Choose a completed scene.')
 const local=input.engine==='piper'
 const takes=[]
 for(const [i,l] of lines.entries()){
 if(!cast.includes(l.actor)||!Number.isInteger(l.actor)||!l.text?.trim()||!actions.includes(l.action))throw Error('Check speaker and dialogue in scene '+(i+1))
 const last=i===lines.length-1
 if(!l.expression||l.expression==='Auto')l.expression=/[?？]/.test(l.text)?'curious':/அடடா|wow|என்னது/i.test(l.text)?'surprise':last?'smile':'deadpan'
 if(!l.shot||l.shot==='Auto')l.shot=i>0&&(last||l.expression==='surprise'||i===1)?'Close':'Two shot'
 }

 const planning={id:j.id,cast,category:input.category,place:input.place,lines:lines.map((l,i)=>({...l,sceneId:j.id+'-'+(i+1)}))}
 if(duration===10&&lines.length===3&&lines.every((l,i)=>l.text===script[i]&&l.actor===i%2)&&planning.place==="Auto")planning.place="Room"
 if(input.explain){instruct(planning,lines);await ensureAssets(planning.library);if(local&&input.language!=='Tamil')throw Error('Offline voice supports Tamil only. Select the approved English-capable profile.')}else{directStory(planning,lines);await ensureAssets(bind(planning))}
 if(local)await cacheVoices(lines,n=>{check(j);phase(j,'Generating voices',String(n)+' new lines')})
 for(const [i,l] of lines.entries()){
 check(j)
 phase(j,'Generating voices',(i+1)+' of '+lines.length)
 const {actor,text}=l
 const key=JSON.stringify([actor,text])
 if(bank.has(key)){takes.push(bank.get(key));continue}
 const custom=input.takes?.[i]
 const prior=parent?.plan.lines[i]
 const saved=parent?.dir+'/voice-'+i+'.pcm'
 if(!local&&custom){takes.push({...custom,source:'upload'});continue}
 if(prior&&local===prior.voice.startsWith('Piper ')&&prior.actor===actor&&prior.text===text&&fs.existsSync(saved)){
 const pcm=fs.readFileSync(saved)
 if(hash(pcm)!==prior.audioHash)throw Error('Scene audio changed. Generate the full video again.')
 takes.push({actor,text,pcm:pcm.toString('base64'),source:prior.voice});continue
 }
 if(!local&&script.some((s,k)=>s===text&&actor===k%2)){takes.push(null);continue}
 if(!voices[actor]&&!(local&&actor===6))throw Error('Aari has no approved automatic voice. Choose a configured speaker.')
 const cached=local&&readVoice(actor,text)
 if(cached){takes.push({actor,text,pcm:cached.toString('base64'),source:'Piper '+localName(actor)});continue}
 const parts=text.match(/.{1,138}(?:\s+|$)|.{1,138}/gu)||[]
 const chunks=[]
 for(const part of parts){
 check(j)
 const wav=local?await offline(actor,part.trim()):await synth(actor,part.trim(),0,i===0?0:i===lines.length-1?2:1,false,true)
 check(j)
 chunks.push(execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ac','1','-ar','22050','-f','s16le','pipe:1'],{input:wav,maxBuffer:8000000}))
 }
 takes.push({actor,text,pcm:Buffer.concat(chunks).toString('base64'),source:local?'Piper '+localName(actor):'Gemini free tier'})
 }
 check(j)
 const demo=duration===10&&lines.length===3&&lines.every((l,i)=>l.text===script[i]&&l.actor===i%2&&!takes[i])
 if(!demo&&scene==null){
 const timed=lines.map((l,i)=>({...l,sceneId:j.id+'-'+(i+1),ref:script.findIndex((s,k)=>s===l.text&&l.actor===k%2)}))
 if(!input.explain)directStory({id:j.id,cast,category:input.category,place:input.place,lines:timed},lines)
 for(const [i,l] of lines.entries())bank.set(JSON.stringify([l.actor,l.text]),takes[i])
 const m=measure(timed,takes,duration)
 if(input.explain&&!m.fit){
 const fallback=automaticDuration(timed,takes,duration)
 if(pass<2&&input.explain.generated){
 phase(j,'Preparing story','Revising lesson for measured speech')
 let revised
 try{revised=await lesson({...input,...input.explain,revision:'Prior spoken duration '+m.spoken+' seconds. Target '+duration*.83+' seconds. Adjust word count proportionally.'})}
 catch(e){if(!fallback)throw e}
 if(revised)return produce(j,{...input,lines:revised,takes:[]},pass+1,bank)
 }
 if(fallback)return produce(j,{...input,duration:fallback,requestedDuration:duration},pass+1,bank)
 throw Error('No natural timing fits the measured narration.')
 }
 if(added){
 const match=fitPairs(timed,takes,duration,added)
 if(match)return produce(j,{...input,lines:lines.filter((_,i)=>match.has(i)),takes:[]},pass,bank)
 }
 if(!input.explain&&(!m.fit||!unique(lines))){
 const compress=compression(input,m,pass)
 const fallback=unique(lines)?automaticDuration(timed,takes,duration):null
 const adjust=()=>{
 phase(j,'Preparing story','Auto-adjusting '+duration+'s to '+fallback+'s to preserve dialogue')
 return produce(j,{...input,duration:fallback,requestedDuration:duration},pass,bank)
 }
 if(pass<(compress?2:4)&&(input.autoWrite===true||!local)&&!input.takes?.some(Boolean)){
 phase(j,'Preparing story','Revising for measured dialogue length · '+(pass+1)+' of 4 · '+m.spoken.toFixed(1)+'s speech')
 const extra=compress?null:expansion(input,m)
 let result
 try{result=await rewrite(input,m,compress||extra)}
 catch(e){check(j);if(fallback)return adjust();throw e}
 const revised=extra?[...lines.slice(0,extra.at),...result,...lines.slice(extra.at)]:result
 check(j)
 return produce(j,{...input,lines:revised,takes:[]},pass+1,bank,extra?{at:extra.at,count:result.length}:null)
 }
 if(fallback)return adjust()
 if(!unique(lines))throw Error('Repeated dialogue would duplicate story beats. Use distinct lines.')
 const suggested=Math.round(m.spoken/.82)
 throw Error('Measured '+m.spoken.toFixed(1)+' seconds of speech for '+duration+' seconds. '+(local&&!input.autoWrite?'Offline custom dialogue is kept local. ':'')+(m.coverage<.75?'At least '+(duration*.75-m.spoken).toFixed(1)+'s more dialogue is needed. ':m.coverage>.9?'Shorten the dialogue by at least '+(m.spoken-duration*.9).toFixed(1)+'s. ':'The line breaks leave insufficient room for natural reactions. ')+'Retry generation or choose about '+suggested+' seconds.')
 }
 }
 phase(j,'Synchronizing lip movements')
 await new Promise(resolve=>setImmediate(resolve))
 prepare({...input,takes},j.id)
 for(const [i,take] of takes.entries())if(take)fs.writeFileSync(j.dir+'/voice-'+i+'.pcm',Buffer.from(take.pcm,'base64'))

 j.progress=0
 await render(j)
}
export function automatic(input){
 const j={id:randomUUID(),progress:0}
 jobs.set(j.id,j)
 phase(j,'Preparing story')
 setImmediate(()=>produce(j,input).catch(e=>{
 j.error=e.name==='TimeoutError'||e.message==='fetch failed'?'Free voice service unavailable. Retry when the connection returns.':e.message
 }))
 return {id:j.id}
}
