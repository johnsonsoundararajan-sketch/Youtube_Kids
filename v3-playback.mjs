import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 for(const key of process.argv.slice(2)){
 const id=fs.readFileSync('rig-check/'+key+'.txt','utf8').trim()
 await page.goto('http://127.0.0.1:4183/?review='+id)
 const v=page.locator('video[src*="'+id+'"]')
 await v.waitFor({timeout:15000})
 await v.scrollIntoViewIfNeeded()
 const result=await v.evaluate(async video=>{
 video.muted=true;await video.play()
 for(let i=0;i<60&&video.currentTime<.4;i++)await new Promise(r=>setTimeout(r,100))
 video.pause()
 return [video.duration,video.currentTime,video.videoWidth,video.videoHeight]
 })
 assert.equal(result[0],30);if(!result[1])process.exitCode=1
 console.log(key,id,result)
 }
}finally{await browser.close()}