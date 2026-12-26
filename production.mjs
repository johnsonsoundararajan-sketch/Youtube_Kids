import {instruct,alignBoard} from './explain.mjs'
import {ensureAssets} from './asset-repair.mjs'
import {bind,credits} from './library.mjs'
import {block} from './acting.mjs'
import {schedule,measure} from './pacing.mjs'
import {inspectFilm} from './scene-qa.mjs'
import {directStory,places} from './direction.mjs'
import {resolveAspectRatioForFormat} from './story-rules.mjs'
import fs from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {score,decode} from './performance.mjs'
import {verifySync} from './verify-sync.mjs'
import script from './recorded.json' with {type:'json'}
import {direct,actions} from './motion.mjs'
export const hash=v=>createHash('sha256').update(v).digest('hex')
export async function fileHash(file){
 const digest=createHash('sha256')
 for await(const chunk of fs.createReadStream(file))digest.update(chunk)
 return digest.digest('hex')
}
export const jobs=new Map()
export const origin='http://127.0.0.1:'+(process.env.PORT||4183)
const write=(dir,key,v)=>fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify(v,null,2))
export function prepare({explain,requestedDuration,cast,lines,takes=[],place,vertical,duration,language,category,previous,scene,voiceSettings},id=randomUUID()){
 if(!Array.isArray(cast)||!cast.length||cast.some(x=>!Number.isInteger(x)||x<0||(x>5&&x!==7))||new Set(cast).size!==cast.length||!['Auto',...places].includes(place)||!Number.isInteger(duration)||duration<1||duration>600||!lines?.length||lines.length>180||!['English','Tamil'].includes(language))throw Error('Check cast, duration, language and setting')
 const dir='renders/'+id
 const parent=jobs.get(previous)
 const demo=!explain&&duration===10&&lines.length===3&&lines.every((l,i)=>l.text===script[i]&&l.actor===i%2&&!takes[i])
 let total=0
 const scenes=lines.map(({actor,text,action,shot,expression},i)=>{
 if(!cast.includes(actor)||typeof text!=='string'||!text.trim()||text.length>500||!actions.includes(action)||!['Two shot','Close'].includes(shot))throw Error('Check scene '+(i+1))
 const ref=script.findIndex((s,k)=>s===text&&actor===k%2)
 const take=takes[i]
 if(take&&(take.actor!==actor||take.text!==text))throw Error('Stale recording')
 if(!take&&ref<0)throw Error('Record or upload scene '+(i+1))
 const pcm=take?Buffer.from(take.pcm,'base64'):Buffer.from(decode(ref).buffer)
 const frames=Math.ceil(pcm.length/1470)+8
 total+=frames
 const l={actor,text,expression:expression||'neutral',action,shot,...(take?.voice?{voice:take.voice}:{}),...(take?.voiceProvider?{voiceProvider:take.voiceProvider}:{})}
 return {...l,action:direct(l,place,i),sceneId:id+'-'+(i+1),ref,frames,offset:demo?[.44,.12,.12][i]:.1,audioHash:hash(pcm),location:place,backgroundId:place,characters:cast,positions:cast.map((actor,index)=>({actor,index,slot:cast.length===2?(index?'right':'left'):cast.length===1?'center':'grid '+(index+1)})),emotion:l.expression,handGesture:direct(l,place,i),listeners:cast.filter(c=>c!==actor).map(actor=>({actor,reaction:'Listen and respond at speech end'})),cameraMovement:shot==='Close'?'Push in':'Drift',props:place==='Room'?['sofa','window']:place==='College'?['board']:['sign'],sfx:[],transition:'continuous'}
 })

 let frame=0
 for(const [i,l] of scenes.entries()){
 l.frames=demo?[102,69,129][i]:l.frames
 if(scene!=null&&parent?.plan.lines[i]){
 const prior=parent.plan.lines[i]
 if(!demo&&l.offset+((takes[i]?Buffer.from(takes[i].pcm,'base64').length/2:decode(l.ref).length)/22050)>prior.duration)throw Error('The new take needs more time. Prepare a full regeneration to reflow the dialogue.')
 l.frames=prior.frames
 if(i!==scene)l.offset=prior.offset
 }
 l.start=frame/30;l.duration=l.frames/30;frame+=l.frames
 }
 if((demo||scene!=null)&&frame!==duration*30)throw Error("Scene duration mismatch")
 const plan={explain,id,requestedDuration,aspect:resolveAspectRatioForFormat(vertical?'youtube_shorts':'short_episode'),cast,vertical:!!vertical,duration,language,category,place,lines:scenes,demo,...(voiceSettings?{voiceSettings}:{})}
 if(demo&&plan.place==="Auto")plan.place="Room"
 if(explain)instruct(plan,lines);else directStory(plan,lines)
 if(!demo){
 if(scene==null)schedule(plan,takes)
 else{
 const m=measure(scenes,takes,duration)
 if(!m.fit)throw Error('Regenerate the complete episode to accommodate new dialogue.')
 let end=0,maxSilence=0
 scenes.forEach((l,i)=>{const c=m.clips[i];l.audioSeconds=c.seconds;l.speechSeconds=c.span;maxSilence=Math.max(maxSilence,c.inside,l.start+l.offset+c.lead-end);end=l.start+l.offset+c.seconds-c.tail})
 maxSilence=Math.max(maxSilence,duration-end)
 if(maxSilence>2)throw Error('Replacement creates a long pause. Regenerate the full episode.')
 plan.pacing={coverage:m.coverage,spokenSeconds:m.spoken,maxSilence}
 }
 }
 const audio=score(plan,takes)
 if(explain)alignBoard(plan);else if(plan.cinema){block(plan);bind(plan)}
 plan.directionHash=hash(JSON.stringify(plan.lines))
 plan.audioHash=hash(audio)
 plan.storyHash=hash(JSON.stringify({cast,lines,place,vertical,language,category,duration}))
 if(scene!=null){
 if(parent?.progress!==100||!scenes[scene]||parent.plan.lines.length!==scenes.length)throw Error('Select a scene from the current completed cut')
 const comparable=l=>JSON.stringify([l.artwork,l.acting,l.actor,l.text,l.action,l.shot,l.expression,l.audioHash,l.location,l.owner,l.cameraMovement,l.environment,l.props,l.walk,l.door,l.physical,l.seated,l.give,l.release,l.prior,l.grab])
 if(parent.plan.place!==place||parent.plan.vertical!==plan.vertical||parent.plan.duration!==duration||JSON.stringify(cast)!==JSON.stringify(parent.plan.cast)||scenes.some((l,i)=>i!==scene&&comparable(l)!==comparable(parent.plan.lines[i])))throw Error('Other scenes changed. Use full regeneration.')
 if(scenes.some((l,i)=>l.frames!==parent.plan.lines[i].frames))throw Error('Recording changes other scene boundaries. Use full regeneration.')
 plan.replace={previous,scene}
 }
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/speech.raw',audio)
 fs.writeFileSync(dir+'/CREDITS.txt',explain?'Triple Circuit presenter. Rough.js and KaTeX MIT, d3-shape ISC. Vectors by SVG Repo.\n'+credits(plan):credits(plan))
 write(dir,'manifest',plan);write(dir,'story',{id,lines,cast,category,language,storyHash:plan.storyHash})
 const job=Object.assign(jobs.get(id)||{},{id,dir,plan,progress:-1,filename:'triple-circuit-'+id+'.mp4'})
 jobs.set(id,job)
 return {...plan,timeline:undefined}
}
export function phase(j,stage,detail=''){
 j.stage=stage;j.detail=detail;j.steps??=[]
 if(j.steps.at(-1)!==stage)j.steps.push(stage)
}
async function ff(args){
 const child=spawn('ffmpeg',['-nostdin','-v','error',...args],{timeout:180000,stdio:['ignore','ignore','inherit']})
 if((await once(child,'close'))[0]!==0)throw Error('Audio or video merge failed')
}
async function streamScene(page,j,l,file){
 const child=spawn('ffmpeg',['-nostdin','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-an',file],{stdio:['pipe','ignore','inherit']})
 const closed=once(child,'close')
 child.stdin.on('error',()=>{})
 try{
 for(let n=0;n<l.frames;n++){
 if(j.cancel)throw Error('Cancelled')
 const t=l.start+n/30
 const buf=Buffer.from(await page.evaluate(t=>window.director.setTime(t),t),'base64')
 await new Promise((resolve,reject)=>child.stdin.write(buf,err=>err?reject(err):resolve()))
 j.framesDone=(j.framesDone||0)+1;j.progress=Math.floor(91*t/j.plan.duration)
 }
 child.stdin.end()
 if((await closed)[0]!==0)throw Error('Scene encode failed')
 }finally{child.kill()}
}
export async function render(j){
 const {id,plan,dir,filename}=j
 await ensureAssets(plan.library)
 const pcm=fs.readFileSync(dir+'/speech.raw')
 if(hash(pcm)!==plan.audioHash||plan.id!==id)throw Error('Generation mismatch')
 let browser
 const temp=dir+'/mix.m4a'
 try{
 phase(j,'Animating characters')
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage()
 await page.goto(origin+'/?capture',{waitUntil:'networkidle'})
 await page.waitForFunction(()=>typeof window.setup==='function')
 await page.evaluate(async plan=>{window.director=await window.setup(plan)},plan)
 const target=plan.lines[plan.replace?.scene??0]
 const seek=async t=>page.evaluate(t=>window.director.setTime(t),t)
 const sample=await seek(target.start+.02)
 await seek(target.start+target.duration*.75)
 if(sample!==await seek(target.start+.02))throw Error('Reverse seek mismatch')
 const files=[]
 for(const [i,l] of plan.lines.entries()){
 phase(j,'Rendering scenes',(i+1)+' of '+plan.lines.length)
 const name='scene-'+i+'.mp4',path=dir+'/'+name
 if(plan.replace&&i!==plan.replace.scene){
 const parent=jobs.get(plan.replace.previous)
 if(!parent||parent.progress!==100||parent.plan.lines[i].frames!==l.frames)throw Error('Invalid source cut')
 await ff(['-ss',String(l.start),'-i',parent.dir+'/'+parent.filename,'-an','-frames:v',String(l.frames),'-c:v','copy',path])
 }
 else await streamScene(page,j,l,path)
 files.push("file '"+name+"'")
 }
 phase(j,'Merging video and audio')
 await browser.close();browser=null
 fs.writeFileSync(dir+'/cut.txt',files.join('\n'))
 await ff(['-f','s16le','-ar','22050','-ac','1','-i',dir+'/speech.raw','-af','acompressor=threshold=0.09:ratio=4:attack=3:release=80,loudnorm=I=-14:TP=-1.5:LRA=7','-ar','48000','-c:a','aac','-b:a',plan.explain?'192k':'96k',temp])
 const file=dir+'/'+filename
 await ff(['-f','concat','-safe','1','-i',dir+'/cut.txt','-i',temp,'-map','0:v','-map','1:a','-c','copy','-metadata','comment='+id,'-movflags','+faststart',file])
 phase(j,'Final quality verification')
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file]))
 const [v]=probe.streams
 if(probe.format.tags.comment!==id||v.nb_frames!=30*plan.duration||v.width!==(plan.vertical?1080:1920)||v.height!==(plan.vertical?1920:1080)||probe.streams.length!==2||plan.lines.some(l=>l.generation!==id))throw Error('Invalid output')
 verifySync(file,pcm,plan)
 inspectFilm(file,plan)
 if(plan.directionHash!==hash(JSON.stringify(plan.lines)))throw Error('Direction changed during export')
 j.digest=await fileHash(file)
 write(dir,'verified',{id,filename,digest:j.digest,directionHash:plan.directionHash,audioHash:plan.audioHash,storyHash:plan.storyHash})
 if(!j.cancel){phase(j,'Video ready');j.progress=100}
 }finally{
 await browser?.close()
 for(const f of [temp,dir+'/cut.txt',...plan.lines.map((_,i)=>dir+'/scene-'+i+'.mp4')])if(fs.existsSync(f))fs.unlinkSync(f)
 }
}
