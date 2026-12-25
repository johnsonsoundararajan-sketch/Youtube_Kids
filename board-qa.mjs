import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {alignBoard,instruct} from './explain.mjs'
const browser=await chromium.launch({channel:'chrome'})
const base='http://127.0.0.1:4183/'
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(base)
 await page.getByText('Whiteboard Explanation',{exact:true}).click()
 await page.getByText('Generate explanation story',{exact:true}).click()
 await page.getByText('Generate Video',{exact:true}).waitFor({timeout:6000})
 assert.equal(await page.locator('article textarea').count(),8)
 await page.goto(base+'?capture',{waitUntil:'networkidle'})
 for(const key of ['sky','triangle']){
 const id=fs.readFileSync('rig-check/'+key+'.txt','utf8')
 const plan=JSON.parse(fs.readFileSync('renders/'+id+'/manifest.json'))
 instruct(plan,structuredClone(plan.lines));alignBoard(plan)
 await page.evaluate(async p=>{window.d=await window.setup(p)},plan)
 for(const [i,l] of plan.lines.entries()){
 const jpg=await page.evaluate(t=>window.d.setTime(t),l.start+l.duration*.81)
 fs.writeFileSync('rig-check/'+key+i+'.jpg',Buffer.from(jpg,'base64'))
 const a=await page.evaluate(t=>window.d.setTime(t),l.accent)
 await page.evaluate(t=>window.d.setTime(t),l.start)
 assert.equal(a===await page.evaluate(t=>window.d.setTime(t),l.accent),true)
 }
 await page.evaluate(()=>window.d.dispose())
 }
 console.log(errors);assert.equal(errors.length,0)
}finally{await browser.close()}