import {bind} from './library.mjs'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const names=['John','Senior','Ram','Siva','Priyanka','Meera']
const dir='rig-check/v12/'
fs.mkdirSync(dir,{recursive:true})
const base=JSON.parse(fs.readFileSync('renders/e67ab856-428c-4877-b2ea-a92d2f59e2fd/manifest.json'))
const browser=await chromium.launch({channel:'chrome'})
try{
const usage={}
for(const [key,location] of Object.entries({A:'Tea shop',B:'Street',C:'Flower shop'})){
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
 const cast=key==='A'?[0]:[]
 const job={cinema:true,cast,timeline:[],lines:[{...base.lines[0],location,vehicle:null,sceneId:key,characters:cast,actor:0,owner:null,start:0,duration:5,action:'Stand',physical:'Stand',walk:false,seated:cast,sip:false,door:key==='C',props:[],acting:{shot:'Seat',accent:2,listener:0,entering:[],leaving:[],intent:'study'}}]}
 bind(job)
 await page.evaluate(async j=>{window.d=await window.setup(j)},job)
 const name=dir+key
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-vf','scale=1280:720','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')

 for(let i=0;i<150;i++){
 const jpg=await page.evaluate(t=>window.d.setTime(t),i/30)
 if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
 
 }
 ff.stdin.end();assert.equal((await done)[0],0)
 fs.writeFileSync(name+'.json',JSON.stringify(job.library,null,2))

 const used=await page.evaluate(()=>window.d.used())
 assert.deepEqual(used.sort(),Object.keys(job.library).sort())
 usage[key]={location,used}
 const stat=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames,duration','-of','json',name+'.mp4'])).streams[0]
 assert.equal(+stat.duration,5);assert.equal(+stat.nb_frames,150)
 execFileSync('ffmpeg',['-v','error','-y','-i',name+'.mp4','-vf','fps=1,scale=320:180,tile=3x2','-frames:v','1',name+'.jpg'])
 console.log(key,stat,used)
 await page.close()
}
fs.writeFileSync(dir+'usage.json',JSON.stringify(usage))
}finally{await browser.close()}