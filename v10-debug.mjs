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
 await page.goto('http://127.0.0.1:4183/?capture&bones',{waitUntil:'networkidle'})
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

 for(const [tag,time] of Object.entries({stride:1.36,grasp:11.1,drink:12.45,sit:18.55})){
 const jpg=await page.evaluate(t=>{window.study.studyWalk=t<5;return window.d.setTime(t)},time)
 fs.writeFileSync(dir+names[id]+'-'+tag+'-debug.jpg',Buffer.from(jpg,'base64'))
 }
 await page.close()
}
}finally{await browser.close()}
