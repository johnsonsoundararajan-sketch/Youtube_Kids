import {speechBounds} from './pacing.mjs'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export function verifySync(path,pcm,job){
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path]))
 const [video,audio]=probe.streams
 assert.equal(probe.format.tags.comment,job.id)
 assert.ok(Math.abs(+video.duration-(job.duration??job.timeline.length/30))<=1/30+.001,'Output duration mismatch')
 assert.ok(Math.abs(+audio.duration-(job.duration??job.timeline.length/30))<.1,'Audio length mismatch')
 assert.equal(video.codec_name,'h264');assert.equal(audio.codec_name,'aac')
 const fps=Number(video.nb_frames)/Number(video.duration)
 const decoded=execFileSync('ffmpeg',['-loglevel','error','-i',path,'-vn','-f','s16le','-ar','22050','-ac','1','pipe:1'],{maxBuffer:Math.max(12000000,pcm.length+100000)})
 assert.ok(Math.abs(decoded.length-pcm.length)<4410)
 let decodedPause
 if(job.pacing){
 const q=speechBounds(decoded)
 decodedPause=Math.max(q.lead,q.tail,q.inside)
 assert.ok(decodedPause<=2,'Decoded silence exceeds two seconds')
 }
 const windows=[]
 // Cross-correlate each decoded turn with the original PCM.
 for(const l of [...job.lines,job.reaction].filter(Boolean)){
 const a=Math.floor((l.start+(l.offset||0)+l.startMs/1000)*22050)
 const b=Math.min(Math.floor(a+(l.endMs-l.startMs)*22.05),pcm.length/2)
 let best=-1,lag=0
 for(let k=-1250;k<=1250;k++){
 let xy=0,xx=0,yy=0
 for(let i=a;i<b;i+=Math.max(31,Math.floor((b-a)/2800))){
 if(i+k<0||i+k>=decoded.length/2)continue
 const x=pcm.readInt16LE(2*i),y=decoded.readInt16LE(2*(i+k))
 xy+=x*y;xx+=x*x;yy+=y*y
 }
 const r=xy/Math.sqrt(1+xx*yy)
 if(r>best){best=r;lag=k}
 }
 assert.ok(best>.45&&Math.abs(lag)<1102,'Decoded audio drift or mismatch')
 const visemes=new Set()
 let largest=0
 for(let n=Math.round(a/735);n<Math.ceil(b/735);n++){
 const c=job.timeline[n]
 if(!c)continue
 assert.equal(c.actor,l.actor)
 assert.ok(c.mix&&Math.abs(Object.values(c.mix).reduce((s,x)=>s+x,0)-1)<.001)
 visemes.add(c.key)
 const t=n/30
 largest=Math.max(largest,Math.abs(Math.round(t*fps)/fps-t)*1000)
 }
 assert.ok(visemes.size)
 assert.ok(Math.abs(lag)<900&&best>.55,"Audio verification failed")
 windows.push({actor:l.actor,estimatedStartMs:Math.round(a/22.05),lagMs:+(lag/22.05).toFixed(2),correlation:+best.toFixed(3),visemes:[...visemes],maxGridRoundingMs:+largest.toFixed(2)})
 }
 const result={decodedPause,id:job.id,fps,frames:video.nb_frames,windows,pcmHash:createHash('sha256').update(pcm).digest('hex'),note:'Decoded PCM lag and frame rounding only. Phoneme boundary error unmeasured.'}
 fs.writeFileSync(path+'.qa.json',JSON.stringify(result,null,2));return result
}
if(process.argv[1]?.endsWith('verify-sync.mjs')){
 const root=process.argv[2]
 const check=(path,dir,file)=>console.log(path,verifySync(path,fs.readFileSync(dir+'/'+file),JSON.parse(fs.readFileSync(dir+'/manifest.json'))).windows.map(w=>w.lagMs))
 if(fs.existsSync(root+'/verified.json'))check(root+'/'+JSON.parse(fs.readFileSync(root+'/verified.json')).filename,root,'speech.raw')
 else if(fs.existsSync(root+'/film.mp4'))check(root+'/film.mp4',root,'speech.raw')
 else for(const f of fs.readdirSync(root).filter(x=>x.endsWith('.mp4')))check(root+'/'+f,root+'/'+f.slice(0,-4),'test.raw')
}
