import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:4183/motion/')
 const set=new Set()
 for(let i=0;i<6;i++){
 await p.locator('#actors button').nth(i).click()
 for(let k=0;k<4;k++){
 await p.locator('#moves button').nth(k).click()
 await p.waitForFunction(()=>{const v=document.querySelector('video');return v.currentTime>0&&v.duration===5&&v.videoWidth===1280})
 set.add(await p.locator('video').evaluate(v=>v.currentSrc))
 }
 }
 assert.equal(set.size,24)
 console.log('24 unique video sources played')
}finally{await b.close()}