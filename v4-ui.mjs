import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base='http://127.0.0.1:4183'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage()
const btn=name=>p.getByRole('button',{name,exact:true})
let calls=0
p.on('request',r=>{if(r.url().endsWith('/episode')&&r.postDataJSON()?.request)calls++})
await p.goto(base)
await btn('Whiteboard Explanation').click()
await p.locator('select').nth(1).selectOption({label:'15 seconds'})
await btn('J').click()
await btn('Generate Story').click()

await p.waitForFunction(()=>document.querySelector('.reading')||document.querySelector('aside button')?.textContent==='Dismiss',null,{timeout:180000})
if(!await p.locator('.reading').count())throw Error(await p.locator('aside').innerText())
console.log(await p.locator('.reading').first().innerText())
await btn('Generate Video').evaluate(el=>{el.click();el.click();el.click()})
await p.waitForURL(/episode=/)
assert.equal(calls,1)
console.log('one request',p.url())
await p.waitForFunction(()=>document.querySelectorAll('.edition video').length===2||[...document.querySelectorAll('.edition button')].some(b=>b.textContent.includes('Retry')),null,{timeout:400000})
console.log(await p.locator('.edition').allInnerTexts())
}finally{await b.close()}