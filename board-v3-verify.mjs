import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const json=p=>JSON.parse(fs.readFileSync(p))
for(const k of process.argv.slice(2)){
 const id=fs.readFileSync('rig-check/'+k+'.txt','utf8')

 const dir='renders/'+id+'/',file=dir+'triple-circuit-'+id+'.mp4'
 const plan=json(dir+'manifest.json')
 assert.equal(plan.cast[0],7)
 assert.equal(plan.duration,30)
 const previous=json('renders/10008873-1bc0-485d-99d1-e0587d9823f8/manifest.json')
 if(k==='optics'){assert.equal(plan.audioHash,previous.audioHash);assert.deepEqual(plan.timeline,previous.timeline)}
 const qa=json(file+'.qa.json')
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,width,height,r_frame_rate,duration','-of','json',file]))
 assert.equal(plan.id,id)
 assert.equal(plan.lines.length,8)
 assert.equal(info.streams[0].nb_frames,'900')
 assert.equal(info.streams[0].codec_name,'h264')
 assert.equal(info.streams[1].codec_name,'aac')
 assert.equal(qa.windows.length,8)
 assert.ok(qa.windows.every(w=>Math.abs(w.lagMs)<33.4&&w.visemes.length))
 if(k!=='optics'){
 assert.ok(!plan.library.earth&&!plan.library.solar)
 assert.ok(plan.lines.every((l,i)=>l.board.step===i&&l.board.type===k))
 }
 const landscape=true
 const [w,h]=landscape?[310,174]:[230,409]
 const sample=(frames,path,cols,filter='scale='+w+':'+h)=>{
 const select='select='+frames.map(n=>'eq(n\\,'+n+')').join('+')
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',file,'-vf',select+','+filter+',tile='+cols+'x'+Math.ceil(frames.length/cols),'-frames:v','1','-q:v','2','rig-check/'+path+'.jpg'])
 }
 sample(plan.lines.flatMap(l=>[.16,.78].map(f=>Math.floor(30*(l.start+l.duration*f)))),k+'-mp4',landscape?4:4)
 const boundary=Math.round(plan.lines[landscape?4:2].start*30)
 sample(Array.from({length:6},(_,i)=>boundary+i-3),k+'-cut',landscape?2:3)
 if(landscape)sample(Array.from({length:6},(_,i)=>Math.round(plan.lines[4].accent*30)+i),k+'-hand',2,'crop=480:418:404:384,scale=210:-2')
 const meter=await import('node:child_process').then(({spawnSync})=>spawnSync('ffmpeg',['-nostats','-i',file,'-vn','-af','ebur128=framelog=verbose','-f','null','-'],{encoding:'utf8'}).stderr)
 const loudness=meter.match(/I:\s+(-?[0-9.]+) LUFS/)?.[1]
 const report={id,loudness,streams:info.streams,voice:plan.lines[0].voice,gestures:plan.lines.map(l=>l.board.gesture),pacing:plan.pacing,lagMs:qa.windows.map(w=>w.lagMs),assets:Object.keys(plan.library)}
 console.log(report);fs.writeFileSync(dir+'board-qa.json',JSON.stringify(report,null,2))
}