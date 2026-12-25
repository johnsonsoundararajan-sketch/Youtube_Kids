import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e.message))
 await page.goto('http://127.0.0.1:4183/')
 await page.getByText('Whiteboard Explanation',{exact:true}).click()
 for(const key of ['sky','triangle']){
 if(key==='triangle'){
 await page.getByText(/Try triangle area/).click()
 await page.locator('select').filter({hasText:'Blueprint'}).selectOption({label:'Green'})
 }
 await page.getByText('Generate explanation story',{exact:true}).click()
 await page.locator('select').filter({hasText:'Offline Tamil'}).selectOption({label:'Offline Tamil · Piper'})
 const req=page.waitForResponse(r=>r.url().endsWith('/automatic'))
 await page.getByText('Generate Video',{exact:true}).click()
 const {id}=await (await req).json();console.log(key,id)
 for(;;){
 const j=await (await fetch('http://127.0.0.1:4183/jobs/'+id)).json()
 if(j.error)throw Error(j.error)
 if(j.progress===100)break
 await page.waitForTimeout(3000)
 }
 await page.locator('video[src="/film/'+id+'"]').waitFor()
 const duration=await page.locator('video[src="/film/'+id+'"]').evaluate(async v=>{await v.play();v.pause();return v.duration})
 console.log('playable',duration)
 fs.writeFileSync('rig-check/'+key+'.txt',id)
 }
}finally{await browser.close()}