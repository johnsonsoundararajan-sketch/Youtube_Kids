import {chromium} from 'playwright'
import fs from 'node:fs'
import {block} from './acting.mjs'
import {execFileSync} from 'node:child_process'
const job=JSON.parse(fs.readFileSync('renders/'+process.argv[2]+'/manifest.json'))
const l=job.lines[2]
l.action='Stand up'
l.seated=l.seated.filter(id=>id!==l.actor)
block(job)
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
 await p.evaluate(async j=>{window.d=await window.setup(j)},job)
 for(const [i,time] of [0,.42,.66,.92,1.17,1.6].entries()){
 const frame=await p.evaluate(t=>window.d.setTime(t),l.start+time)
 fs.writeFileSync('rig-check/rise'+i+'.jpg',Buffer.from(frame,'base64'))
 }
 execFileSync('ffmpeg',['-v','error','-y','-i','rig-check/rise%d.jpg','-vf','crop=500:980:1210:80,scale=164:-2,tile=6x1','-frames:v','1','rig-check/rise.jpg'])
}finally{await b.close()}
