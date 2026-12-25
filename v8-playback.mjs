import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 for(const id of process.argv.slice(2)){
 const plan=JSON.parse(fs.readFileSync('renders/'+id+'/manifest.json'))
 await p.goto('http://127.0.0.1:4183/?review='+id)
 const stats=await p.locator('video').evaluate(async v=>{
 v.muted=true
 await v.play()
 for(const t of [.1,.6,.95])await new Promise(r=>{v.onseeked=r;v.currentTime=v.duration*t})
 v.pause()
 return [v.currentSrc,v.duration,v.videoWidth,v.videoHeight,v.currentTime]
 },null,{timeout:30000})
 console.log(stats,plan.pacing)
 assert.ok(stats[0].includes(id))
 assert.ok(Math.abs(stats[1]-plan.duration)<.1)
 assert.deepEqual(stats.slice(2,4),[1920,1080])
 }
}finally{await b.close()}
