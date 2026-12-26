import {story as bilingual,episode,rejected,startStoryGeneration,getStoryGeneration,resumeStoryGeneration,cancelStoryGeneration} from './episodes.mjs'
import {lesson} from './explain.mjs'
import {automatic} from './automatic.mjs'
import {studio} from './publish.mjs'
import http from 'node:http'
import fs from 'node:fs'
import {synth} from './neural.mjs'
import {audition} from './voice-api.mjs'
import {listVoices,synthesize as synthesizeEdge,readVoiceSettings,saveCharacterVoice} from './edge-tts.mjs'
import {jobs,origin,prepare,render,fileHash,hash} from './production.mjs'
const port=Number(process.env.PORT||4183)
async function readJson(req,limit){
 let raw=''
 req.setEncoding('utf8')
 for await(const part of req){raw+=part;if(raw.length>limit)throw Error('Request is too large.')}
 return JSON.parse(raw)
}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,origin),path=url.pathname
 const json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))}
 try{
 if(req.method!=='GET'&&req.headers.origin!==origin)throw Error('Open '+origin)
 if(req.headers.host!==new URL(origin).host)throw Error('Invalid host')
 res.setHeader('Cache-Control','no-store')
 if(await studio(req,res,url,json))return
 if(path==='/audition'||path.startsWith('/audition/'))return await audition(req,res,json)
 if(path==='/edge/voices'&&req.method==='GET')return json({voices:await listVoices(true)})
 if(path==='/edge/settings'&&req.method==='GET')return json(readVoiceSettings())
 if(path==='/edge/sample'&&req.method==='POST'){
 const {voice,text,rate,pitch,volume}=await readJson(req,12000)
 const audio=await synthesizeEdge({voice,text,rate,pitch,volume})
 res.setHeader('Content-Type','audio/mpeg')
 res.setHeader('Content-Disposition','inline; filename="voice-preview.mp3"')
 return res.end(audio)
 }
 if(path==='/edge/default'&&req.method==='POST'){
 const data=await readJson(req,12000)
 const available=await listVoices(true)
 if(!available.some(voice=>voice.id===data.voice))throw Error('That voice is no longer available. Refresh voices and retry.')
 return json(saveCharacterVoice(data))
 }
 if(path==='/story-jobs'&&req.method==='POST'){
  const data=await readJson(req,100000)
  return json(startStoryGeneration(data))
 }
 const storyJobRoute=path.match(/^\/story-jobs\/([a-f0-9-]{36})(?:\/(resume))?$/i)
 if(storyJobRoute){
  const [,id,action]=storyJobRoute
  if(req.method==='GET'&&!action)return json(getStoryGeneration(id))
  if(req.method==='POST'&&action==='resume')return json(resumeStoryGeneration(id))
  if(req.method==='DELETE'&&!action)return json(cancelStoryGeneration(id))
 }
 if(path==='/speech'&&req.method==='POST'){
 let raw=''
 req.setEncoding('utf8')
 for await(const part of req){raw+=part;if(raw.length>2000)throw Error('Line too long')}
 const {actor,text,variant,beat}=JSON.parse(raw)
 const wav=await synth(actor,text,variant,beat)
 res.setHeader('Content-Type','audio/wav');res.setHeader('Cache-Control','no-store')
 return res.end(wav)
 }
 if(req.method==='POST'&&['/episode','/bilingual'].includes(path)){
 let body='';req.setEncoding('utf8');for await(const part of req){body+=part;if(body.length>100000)throw Error('Story too long')}
 const data=JSON.parse(body)
 return json(path==='/episode'?episode(data):await bilingual(data))
 }
 if(path==='/review'&&req.method==='POST'){
 let raw='';for await(const part of req)raw+=part
 const {id}=JSON.parse(raw)
 if(rejected(id))throw Error('Source review failed. Regenerate this story.')
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid generation')
 const dir='renders/'+id
 const info=JSON.parse(fs.readFileSync(dir+'/verified.json')),plan=JSON.parse(fs.readFileSync(dir+'/manifest.json')),story=JSON.parse(fs.readFileSync(dir+'/story.json'))
 if(info.directionHash&&info.directionHash!==hash(JSON.stringify(plan.lines)))throw Error('Scene plan has changed')
 if(info.id!==id||plan.id!==id||story.id!==id||info.storyHash!==story.storyHash||info.audioHash!==plan.audioHash||info.filename!=='triple-circuit-'+id+'.mp4')throw Error('Generation mismatch')
 if(info.digest!==await fileHash(dir+'/'+info.filename))throw Error('Video content has changed')
 if(!jobs.has(id))jobs.set(id,{...info,dir,plan,progress:100})
 return json({plan:{...plan,timeline:undefined},lines:story.lines})
 }
 if((path==='/lesson'||path==='/plan'||path==='/automatic')&&req.method==='POST'){
 let raw='';req.setEncoding('utf8')
 for await(const part of req){raw+=part;if(raw.length>40000000)throw Error('Recording limit exceeded')}
 if(path==='/lesson')return json(await lesson(JSON.parse(raw)))
 return json(path==='/automatic'?automatic(JSON.parse(raw)):prepare(JSON.parse(raw)))
 }
 if(path==='/jobs'&&req.method==='POST'){
 let raw='';for await(const part of req)raw+=part
 const {id,approved}=JSON.parse(raw),j=jobs.get(id)
 if(!j||j.progress!==-1||!approved||j.cancel)throw Error('Approve a fresh scene plan')
 j.progress=0;json({id});render(j).catch(e=>{console.error(e);j.error=e.message});return
 }
 const [,route,id]=path.split('/'),j=jobs.get(id)
 if(route==='take'&&/^[012]$/.test(id)){
 res.setHeader('Content-Type','audio/wav')
 return fs.createReadStream('takes/'+id+'.wav').pipe(res)
 }
 if(route==='jobs'&&j){
 if(req.method==='DELETE')j.cancel=true
 return json({id,stage:j.stage,detail:j.detail,steps:j.steps,frames:j.framesDone,progress:j.progress,error:j.cancel?'Cancelled':j.error})
 }
 if(path==='/assets-dev/'||path==='/assets-dev/usage.json'){
 const usage=path.endsWith('json')
 res.setHeader('Content-Type',usage?'application/json':'text/html; charset=utf-8')
 res.setHeader('Cache-Control','no-store')
 return res.end(fs.readFileSync('rig-check/v12/'+(usage?'usage.json':'index.html')))
 }
 const sample=/^\/assets-dev\/[ABC]\.mp4$/.test(path)
 if(path==='/motion/'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return fs.createReadStream('rig-check/v10/index.html').pipe(res)
 }
 const study=/^\/motion\/(John|Ram|Siva|Priyanka|Meera|Senior)-[ABCD]\.mp4$/.test(path)
 if(sample||study||route==='film'&&j?.progress===100&&!j.cancel){
 const file=sample?'rig-check/v12/'+path.slice(12):study?'rig-check/v10/'+path.slice(8):j.dir+'/'+j.filename,size=fs.statSync(file).size
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=Number(range?.[1]||0),end=Math.min(size-1,Number(range?.[2]||size-1))
 if(start>end){res.writeHead(416);return res.end()}
 res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,...range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{}})
 return fs.createReadStream(file,{start,end}).pipe(res)
 }
 if(path.includes('..'))throw Error('Invalid path')
 const file='dist'+(path==='/'?'/index.html':path)
 if(!/^dist\/[\w./-]+$/.test(file)||file.includes('..')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',txt:'text/plain; charset=utf-8',svg:'image/svg+xml',png:'image/png',html:'text/html'})[file.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
 }catch(e){res.statusCode=e.status||400;json({error:e.message})}
}).listen(port,'127.0.0.1',()=>console.log(origin))





