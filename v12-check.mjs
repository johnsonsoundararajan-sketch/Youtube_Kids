import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {directStory} from './direction.mjs'
import {bind} from './library.mjs'
import registry from './registry.json' with {type:'json'}
import script from './recorded.json' with {type:'json'}
const origin='http://127.0.0.1:4183'
for(const [text,asset] of [['At the tea shop','chai'],['On the road','road'],['At the flower shop','florist'],['Inside the office','studio'],['At the airport',null]]){
 const lines=[{actor:0,text,action:'Auto',sceneId:'test-1'}],plan={id:'test',cast:[0],place:'Auto',lines}
 directStory(plan,lines)
 if(asset)assert.ok(bind(plan)[asset]);else assert.throws(()=>bind(plan),/Missing reviewed/)
}
const body={cast:[0,1],place:'Room',vertical:false,language:'Tamil',category:'Relationship comedy',duration:10,lines:script.map((text,i)=>({text,actor:i%2,action:'Auto',shot:'Two shot',expression:'curious'}))}
const plan=await (await fetch(origin+'/plan',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
assert.ok(plan.library?.studio,plan.error||'Missing studio')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto(origin+'/assets-dev/',{waitUntil:'networkidle'})
 const status=await page.locator('b').allTextContents()
 console.log(status.length,'entries',status.filter(s=>!s.includes('verified')))
 assert.equal(status.length,Object.keys(registry).length)
 assert.ok(status.every(s=>s.includes('verified')))
 for(const video of await page.locator('video').all()){
 assert.equal(await video.evaluate(async v=>{await v.play();v.pause();return v.duration}),5)
 }
 assert.equal(await page.locator('video').count(),3)
 await page.goto(origin+'/?capture',{waitUntil:'networkidle'})
 assert.ok(await page.evaluate(async j=>{const d=await window.setup(j);return d.setTime(.2).length>1000},{...plan,timeline:[]}))
 console.log('Planner, missing-set rejection, Room preview and three MP4 playback checks passed')
}finally{await browser.close()}