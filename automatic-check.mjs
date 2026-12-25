import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const offline=process.argv.includes('--offline')
const scripts=[
 'John: காபி எங்கே?\nSenior Akka: சர்க்கரை இல்லையே!\nJohn: அப்போ பில்லை மட்டும் கொடுங்க!',
 'John: பஸ் எப்ப வரும்?\nSenior Akka: நீ நடந்ததும்.\nJohn: அதுக்காகவே ஒரு அடி நடக்கிறேன்!'
]
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage(),results=[],errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(r.url().endsWith('/speech'))errors.push('manual voice')})
await p.goto('http://127.0.0.1:4183/',{waitUntil:'networkidle'})
const click=name=>p.getByRole('button',{name,exact:true}).click({timeout:10000})
await click('Custom story')
for(const [i,script] of scripts.entries()){
 await p.getByPlaceholder(/One line/).fill(script)
 if(offline)await p.getByLabel('Dialogue voices').selectOption('piper')
 assert.equal(await p.locator('video').count(),0)
 await p.getByRole('button',{name:'Generate Video',exact:true}).waitFor()
 assert.equal(await p.locator('input[type=file]:visible').count(),0)
 const response=p.waitForResponse(r=>r.url().endsWith('/automatic'))
 await click('Generate Video')
 const {id}=await (await response).json()
 console.log(i,id)
 await p.waitForFunction(()=>document.querySelector('video')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Retry'),null,{timeout:480000})
 const v=p.locator('video')
 if(!await v.count())throw Error(await p.locator('aside').innerText())
 assert.equal(await v.getAttribute('src'),'/film/'+id)
 await v.evaluate(async el=>{el.muted=true;await el.play();for(let t of [8,2])await new Promise(resolve=>{el.onseeked=resolve;el.currentTime=t});el.pause()})
 const dir='renders/'+id+'/',read=f=>JSON.parse(fs.readFileSync(dir+f)),info=read('verified.json'),plan=read('manifest.json'),qa=read(info.filename+'.qa.json')
 assert.equal(info.id,id);assert.equal(plan.id,id);assert.equal(+qa.frames,300)
 assert.equal(plan.lines.map(l=>l.text).join('|'),script.split('\n').map(s=>s.split(': ')[1]).join('|'))
 assert.ok(plan.lines.every(l=>l.generation===id&&(offline?l.voice===(l.actor===1?'Piper HemaLatha':'Piper ValluvarNeural'):l.voice==='Gemini free tier')))
 const status=await p.locator('[role=status]').first().innerText()
 assert.ok(status.includes('Video ready'))
 const sheet=(offline?'offline-':'automatic-')+i+'.jpg'
 execFileSync('ffmpeg',['-v','error','-y','-i',dir+info.filename,'-vf','fps=1,scale=280:-2,tile=2x5','-frames:v','1',sheet])
 const result={...info,status,place:plan.place,lag:qa.windows.map(w=>w.lagMs)}
 console.log(result.place,result.lag)
 results.push(result);fs.writeFileSync(offline?'offline-results.json':'automatic-results.json',JSON.stringify(results,null,2))
 if(offline)break
}
if(!offline)for(const key of ['id','digest','audioHash','storyHash','place'])assert.notEqual(results[0][key],results[1][key])
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await browser.close()}
