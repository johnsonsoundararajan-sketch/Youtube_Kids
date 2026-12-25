import {chromium} from 'playwright'
import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const names=['John','Senior','Ram','Siva','Priyanka','Meera']
const dir='rig-check/v10/'
fs.mkdirSync(dir,{recursive:true})
const base=JSON.parse(fs.readFileSync('renders/e67ab856-428c-4877-b2ea-a92d2f59e2fd/manifest.json'))
const browser=await chromium.launch({channel:'chrome'})
try{
for(const id of process.argv.slice(2).map(Number)){
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
 const job={cinema:true,cast:[id],timeline:[],lines:[]}
 let start=0
 function line(action,duration,shot='Seat',sit=false){
 const sip=action==='Drink',walk=action==='Walk'
 job.lines.push({...base.lines[0],sceneId:'study',text:action,characters:[id],actor:sip?-1:id,owner:sip?id:null,action:sip?'Stand':action,physical:action,start,duration,walk,seated:sit?[id]:[],sip,props:sip?['cup']:[],acting:{shot,accent:duration*.48,listener:id,entering:action==='Sit'?[id]:[],leaving:[],intent:'study'}})
 start+=duration
 }
 line('Walk',5)
 line('Ask',1.6,'Medium');line('Reveal',1.8,'Medium');line('Nod',1.6,'Medium')
 line('Drink',5,'Object',true)
 line('Walk',2.6);line('Sit',2.4,'Seat',true)
 await page.evaluate(async j=>{window.study=j;window.d=await window.setup(j)},job)
 for(const [k,key] of ['A','B','C','D'].entries()){
 if(process.env.STUDIES&&!process.env.STUDIES.includes(key))continue
 const name=dir+names[id]+'-'+key
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-vf','scale=1280:720','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 const log=[]
 for(let i=0;i<150;i++){
 const [jpg,r]=await page.evaluate(t=>{window.study.studyWalk=t<5;return [window.d.setTime(t),window.d.telemetry[0]]},k*5+i/30)
 if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
 log.push(r)
 }
 ff.stdin.end();assert.equal((await done)[0],0)
 fs.writeFileSync(name+'.json',JSON.stringify(log))
 const crop=['crop=740:710:270:10','crop=500:660:390:20','crop=550:630:365:55','crop=490:708:395:10'][k]
 execFileSync('ffmpeg',['-v','error','-y','-i',name+'.mp4','-vf','fps=2,'+crop+',scale=155:-2,tile=5x2','-frames:v','1',name+'.jpg'])
 let drift=0,velocity=0
 for(let i=1;i<150;i++)for(let j=0;j<2;j++){
 const a=log[i-1].limbs[j],b=log[i].limbs[j]
 const delta=n=>Math.hypot(...a.points[n].map((v,c)=>v-b.points[n][c]))
 if(a.contact&&b.contact)drift=Math.max(drift,delta(6))
 velocity=Math.max(velocity,delta(2))
 assert.ok(b.bend<=2.49&&Number.isFinite(velocity))
 }
 console.log(name,drift.toFixed(3),velocity.toFixed(2))
 }
 await page.close()
}
}finally{await browser.close()}
