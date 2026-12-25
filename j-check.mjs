import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {bind} from './library.mjs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const root='http://127.0.0.1:4183/'
 await page.goto(root)
 for(const mode of ['Animated Comedy','Whiteboard Explanation']){
 await page.getByText(mode,{exact:true}).click()
 const j=page.locator('.cast button').filter({hasText:/^J$/})
 await j.click({timeout:4000})
 assert.equal(await page.locator('.cast button').filter({hasText:/J$/}).getAttribute('aria-pressed'),'true')
 assert.ok(await page.locator('.cast img[src*="J_Char"]').evaluate(async im=>{await im.decode();return im.naturalWidth>0}))
 }
 await page.goto(root+'?capture',{waitUntil:'networkidle'})
 const p=JSON.parse(fs.readFileSync('renders/'+fs.readFileSync('rig-check/sky.txt','utf8')+'/manifest.json'))
 p.cast=[7];for(const l of p.lines){l.actor=7;l.characters=[7];l.positions=[{actor:7,pose:'Stand'}]}
 for(const cue of p.timeline)if(cue)cue.actor=7
 for(const mode of ['board','comedy']){
 if(mode==='comedy'){
 delete p.explain
 for(const l of p.lines)Object.assign(l,{location:'Tea shop',seated:[],owner:null,props:[],environment:{light:'day'},acting:{shot:'Seat',accent:1,listener:7,entering:[],leaving:[],intent:'study'}})
 bind(p)
 }
 await page.evaluate(async job=>{window.d=await window.setup(job)},p)
 for(const [i,t] of [0,1,5,6].entries())fs.writeFileSync('rig-check/j'+mode+i+'.jpg',Buffer.from(await page.evaluate(t=>window.d.setTime(t),t),'base64'))
 await page.evaluate(()=>window.d.dispose())
 console.log(mode,'passed')
 }
}finally{await browser.close()}