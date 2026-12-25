import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {score,validate} from './performance.mjs'
import {verifySync} from './verify-sync.mjs'
import script from './recorded.json' with {type:'json'}
import {phones} from './alignment.mjs'
const names=['John','Senior-Akka','Ram','Siva','Priyanka','Meera']
const mixed=phones('நான் single தான்')
assert.deepEqual([...new Set(mixed.map(x=>x.lang))],['ta','en'])
const root='renders/'+randomUUID()
fs.mkdirSync(root);console.log(root)
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
await page.goto('http://127.0.0.1:4183/?capture',{waitUntil:'networkidle'})
for(const [id,name] of names.entries()){
 const job={id:randomUUID(),study:id,place:'Room',cast:[id,(id+1)%6],lines:script.map((text,i)=>({actor:i%2,text,action:['Ask','Shrug','Reveal'][i],shot:'Two shot',duration:[3.4,2.3,4.3][i],start:[0,3.4,5.7][i]}))}
 // Use identical dialogue recordings for comparative motion tests only.
 const map=job.cast
 job.cast=[0,1]
 const pcm=score(job,[])
 job.cast=map
 for(const l of job.lines)l.actor=map[l.actor]
 for(const c of job.timeline)if(c)c.actor=map[c.key==='laugh'?0:c.actor]
 job.reaction.actor=id
 validate(job)
 const dir=root+'/'+name
 fs.mkdirSync(dir)
 fs.writeFileSync(dir+'/manifest.json',JSON.stringify(job))
 fs.writeFileSync(dir+'/test.raw',pcm)
 await page.evaluate(async j=>{window.study=await window.setup(j)},job)
 const frame=n=>page.evaluate(t=>window.study.setTime(t),n/30)
 const first=await frame(30)
 await frame(150)
 assert.equal(await frame(30),first)
 for(let n=0;n<300;n+=2)fs.writeFileSync(dir+'/'+String(n/2).padStart(3,'0')+'.jpg',Buffer.from(await frame(n),'base64'))
 await page.evaluate(()=>window.study.dispose())
 const file=root+'/'+name+'.mp4'
 execFileSync('ffmpeg',['-v','error','-framerate','15','-i',dir+'/%03d.jpg','-f','s16le','-ar','22050','-ac','1','-i',dir+'/test.raw','-metadata','comment='+job.id,'-c:v','libx264','-threads','2','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac','-b:a','64k','-movflags','+faststart',file],{timeout:30000})
 verifySync(file,pcm,job)
 execFileSync('ffmpeg',['-v','error','-i',file,'-vf','fps=1,scale=145:145,tile=10x1','-frames:v','1',root+'/strip'+id+'.jpg'])
 for(let n=0;n<150;n++)fs.unlinkSync(dir+'/'+String(n).padStart(3,'0')+'.jpg')
 console.log(name)
}
execFileSync('ffmpeg',['-v','error','-i',root+'/strip%d.jpg','-vf','tile=1x6','-frames:v','1',root+'/all.jpg'])
fs.writeFileSync('study-results.json',JSON.stringify({root,names}))
}finally{await browser.close()}
