import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
 const base=JSON.parse(fs.readFileSync('renders/445b690a-8733-4d69-9c4e-251475be1c93/manifest.json'))
 for(const [i,cast] of [[0,[0,1]],[1,[2,3]],[2,[4,5]]]){
 const job=structuredClone(base)
 job.cast=cast;job.place=['Room','College','Bus stop'][i]
 delete job.reaction
 job.lines.forEach((l,n)=>l.actor=cast[n%2])
 const data=await page.evaluate(async j=>{
 const rig=await window.setup(j)
 const a=rig.setTime(1.26),b=rig.setTime(4.08),c=rig.setTime(1.26)
 rig.dispose()
 return [a,b,a===c]
 },job)
 assert.ok(data[2]);assert.notEqual(data[0],data[1])
 for(let n=0;n<2;n++)fs.writeFileSync('rig-'+(2*i+n)+'.jpg',Buffer.from(data[n],'base64'))
 }
 console.log('All three mesh pairs passed reverse seek and frame change.')
}finally{await browser.close()}
