import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage(),errors=[]
p.on('pageerror',e=>errors.push(String(e)))
await p.goto('http://127.0.0.1:4183/?capture')
await p.waitForFunction(()=>typeof window.setup==='function')
fs.mkdirSync('rig-check',{recursive:true})
const actions=['Stand','Ask','Wave','Cross arms','Point','Walk','Run','Sit','Stand up','Laugh','Confusion','Nod','Surprise','Reveal','Shrug']
for(let id=0;id<7;id++){
 const images=await p.evaluate(async({id,actions})=>{
 const lines=actions.map((action,i)=>({action,actor:id,start:i*3,duration:3,offset:0,endMs:2600,text:''}))
 const d=await window.setup({study:id,isolated:true,fullBody:true,place:'Room',cast:[id],lines})
 const frames=actions.map((_,i)=>d.setTime(i*3+1.25))
 for(const i of [2,5,6,7,8])if(d.setTime(i*3+.35)===frames[i])throw Error('unchanged action '+actions[i])
 if(d.setTime(1.25)!==frames[0])throw Error('seek mismatch')
 d.dispose();return frames
 },{id,actions})
 assert.ok(new Set(images).size===actions.length)
 images.forEach((b,i)=>fs.writeFileSync('rig-check/'+id+'-'+i+'.jpg',Buffer.from(b,'base64')))
 console.log(id,images.length)
}
assert.deepEqual(errors,[])
fs.writeFileSync('rig-check/report.json',JSON.stringify({actions,actors:7,errors},null,2))
}finally{await browser.close()}
