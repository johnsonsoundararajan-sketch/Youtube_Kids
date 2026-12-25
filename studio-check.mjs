import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {a}=JSON.parse(fs.readFileSync('v6-regression.json'))
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1366,height:900}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://127.0.0.1:4183/?review='+a.id,{waitUntil:'networkidle'})
const click=name=>p.getByRole('button',{name,exact:true}).click({timeout:10000})
await p.screenshot({path:'studio-v6.jpg'})
const v=p.locator('video')
await v.evaluate(async el=>{el.muted=true;await el.play();for(let t of [8,1])await new Promise(resolve=>{el.onseeked=resolve;el.currentTime=t});el.pause()})
const [download]=await Promise.all([p.waitForEvent('download'),p.getByText('Download MP4').click()])
assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync('renders/'+a.id+'/'+a.filename)))
await click('Approve video')
await click('Approve metadata')
assert.ok(await p.getByText('Review and confirm upload').isDisabled())
await p.locator('fieldset textarea').last().fill('Edited')
assert.equal(await p.getByText('Review and confirm upload').count(),0)
await p.locator('article').nth(1).locator('select').nth(1).selectOption('Nod')
assert.equal(await v.count(),0)
await click('Regenerate scene 2')

await v.waitFor({timeout:240000})
const id=(await v.getAttribute('src')).split('/').pop()
assert.notEqual(id,a.id)
for(let i=0;i<3;i++)assert.equal(fs.readFileSync('renders/'+a.id+'/scene-'+i+'.mp4').equals(fs.readFileSync('renders/'+id+'/scene-'+i+'.mp4')),i!==1)
await p.getByLabel('Dialogue 1').fill('New text')
assert.equal(await v.count(),0)
assert.equal(await p.getByText('Approve video').count(),0)
await p.setViewportSize({width:390,height:844})
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
assert.deepEqual(errors,[])
console.log('PASS',id)
fs.writeFileSync('v6-ui.json',JSON.stringify({id,source:a.id,errors,changed:[1],unchanged:[0,2]},null,2))
}finally{await browser.close()}
