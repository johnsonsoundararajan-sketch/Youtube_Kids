import {places,directStory} from './direction.mjs'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const cast=[0,2]
const lines=[...places,'Car','Bus','Train','Bike'].map((name,i)=>({actor:i%2?2:0,text:'Scene',action:'Auto',shot:'Two shot',direction:places.includes(name)?{phase:'inside',location:name}:{phase:'travel',vehicle:name},sceneId:'test-'+(i+1),start:i*2,duration:2,offset:.1,endMs:1250}))
const plan={timeline:[],cast,lines,id:'test',place:'Auto'}
directStory(plan,lines.map(l=>({...l})))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
 await p.evaluate(async j=>{window.d=await window.setup(j)},plan)
 for(const [i,l] of lines.entries()){
 const data=await p.evaluate(t=>window.d.setTime(t),l.start+1)
 fs.writeFileSync('rig-check/set-'+i+'.jpg',Buffer.from(data,'base64'))
 }
 execFileSync('ffmpeg',['-v','error','-y','-i','rig-check/set-%d.jpg','-vf','scale=208:-2,tile=4x6','-frames:v','1','rig-check/locations.jpg'])
 console.log(lines.map(l=>l.location).join(', '))
}finally{await b.close()}