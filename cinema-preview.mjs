import {block} from './acting.mjs'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {directStory} from './direction.mjs'
const dir='renders/'+process.argv[2]+'/'
const job=JSON.parse(fs.readFileSync(dir+'manifest.json'))
const raw=JSON.parse(fs.readFileSync(dir+'story.json')).lines
job.vertical=process.argv.includes('portrait')
directStory(job,raw);block(job)
console.log(job.lines.map(l=>[l.start.toFixed(2),l.location,l.owner,l.action]))
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
await page.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
await page.evaluate(async j=>{window.d=await window.setup(j)},job)
for(const [i,t] of [.02,job.lines[0].duration*.75,.02,.02].entries())fs.writeFileSync('rig-check/seek'+i+'.jpg',Buffer.from(await page.evaluate(t=>window.d.setTime(t),t),'base64'))
if(process.argv.includes('seek'))process.exitCode=0
else console.log(await page.evaluate(()=>{const start=performance.now();for(let i=0;i<5;i++)window.d.setTime(i/30);return (performance.now()-start)/5}));console.time('sample');for(let [i,l] of job.lines.entries()){
const data=await page.evaluate(t=>window.d.setTime(t),l.start+l.duration*.63)
fs.writeFileSync('rig-check/cine'+i+'.jpg',Buffer.from(data,'base64'))
}
if(process.argv.includes('lift'))for(let i=0;i<10;i++)fs.writeFileSync('rig-check/lift'+i+'.jpg',Buffer.from(await page.evaluate(t=>window.d.setTime(t),10.56+i*.10),'base64'))
console.timeEnd('sample');execFileSync('ffmpeg',['-v','error','-y','-i','rig-check/cine%d.jpg','-vf',job.vertical?'scale=205:-2,tile=4x2':'scale=456:-2,tile=2x5','-frames:v','1','rig-check/check.jpg'])
}finally{await browser.close()}