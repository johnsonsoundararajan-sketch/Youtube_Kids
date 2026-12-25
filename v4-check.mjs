import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
const origin='http://127.0.0.1:'+(process.env.PORT||4185)
const read=file=>JSON.parse(fs.readFileSync(file))
const ids=read('rig-check/v4.json')
for(const id of ids){
 let e
 for(let n=0;n<180;n++){
 e=read('.tc-private/episodes.json').find(e=>e.id===id)
 if(Object.values(e.variants).every(v=>['ready','failed'].includes(v.state)))break
 await new Promise(r=>setTimeout(r,4000))
 }
 const hashes=new Set(),times=new Set()
 for(const [lang,v] of Object.entries(e.variants)){
 assert.equal(v.state,'ready',v.error)
 const dir='renders/'+v.id+'/',file=dir+read(dir+'verified.json').filename
 const plan=read(dir+'manifest.json'),qa=read(file+'.qa.json')
 assert.equal(plan.language,lang);assert.equal(plan.explain.episode,id)
 assert.equal(plan.explain.generation,e.generation)
 hashes.add(plan.audioHash);times.add(JSON.stringify(plan.timeline))
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,width,height,duration','-of','json',file]))
 assert.equal(info.streams[0].nb_frames,'450');assert.equal(info.streams[1].codec_name,'aac')
 assert.equal(qa.windows.length,4)
 assert.ok(qa.windows.every(w=>Math.abs(w.lagMs)<34&&w.visemes.length))
 assert.ok(plan.lines.every(l=>l.handGesture==='Rest'&&/[\u0b80-\u0bff]/.test(l.board.heading)===(lang==='Tamil')))
 if(!process.env.UI_ONLY){
 const frames=plan.lines.flatMap(l=>[.25,.75].map(x=>Math.floor(30*(l.start+l.duration*x))))
 const filter='select='+frames.map(n=>'eq(n\\,'+n+')').join('+')+',scale='+(e.vertical?'180:320':'300:168')+',tile=4x2'
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',file,'-vf',filter,'-frames:v','1','-q:v','2','rig-check/'+e.key+lang+'.jpg'])
 }
 console.log(e.key,lang,plan.pacing.spokenSeconds,Math.max(...qa.windows.map(w=>Math.abs(w.lagMs))),v.id)
 }
 assert.equal(hashes.size,2);assert.equal(times.size,2)
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 await p.goto(origin+'/?episode='+id)
 await p.locator('.edition video').nth(1).waitFor({timeout:18000})
 assert.equal(await p.locator('video').count(),2)
 for(const [lang,v] of Object.entries(e.variants)){
 const card=p.locator('[data-language="'+lang+'"]')
 const video=card.locator('video')
 assert.equal(await video.getAttribute('src'),'/film/'+v.id)
 await video.scrollIntoViewIfNeeded()
 assert.ok(await video.evaluate(async v=>{v.muted=true;await v.play();for(let n=0;n<60&&v.currentTime<.2;n++)await new Promise(r=>setTimeout(r,100));v.pause();return v.currentTime>0&&v.duration===15}))
 }
 console.log(e.key,'two playable cards')
 }finally{await browser.close()}
}