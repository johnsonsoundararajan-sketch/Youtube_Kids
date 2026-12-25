import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const old={sky:'6c767f6d-28b8-44ff-8dc6-253dee973017',triangle:'9d673d7f-88d0-43e6-a48e-a2373cfda0b4'}
const json=p=>JSON.parse(fs.readFileSync(p))
for(const k of process.argv.slice(2)){
 const id=fs.readFileSync('rig-check/'+k+'.txt','utf8')
 assert.notEqual(id,old[k])
 const dir='renders/'+id+'/',file=dir+'triple-circuit-'+id+'.mp4'
 const previous=json('renders/'+old[k]+'/manifest.json'),plan=json(dir+'manifest.json')
 assert.equal(plan.audioHash,previous.audioHash)
 assert.deepEqual(plan.timeline,previous.timeline)
 const qa=json(file+'.qa.json')
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,width,height,r_frame_rate,duration','-of','json',file]))
 const landscape=k==='sky'
 const [w,h]=landscape?[460,258]:[230,409]
 const sample=(frames,path,cols,filter='scale='+w+':'+h)=>{
 const select='select='+frames.map(n=>'eq(n\\,'+n+')').join('+')
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',file,'-vf',select+','+filter+',tile='+cols+'x'+Math.ceil(frames.length/cols),'-frames:v','1','-q:v','2','rig-check/'+path+'.jpg'])
 }
 sample(plan.lines.flatMap(l=>[.16,.78].map(f=>Math.floor(30*(l.start+l.duration*f)))),k+'-mp4',landscape?4:4)
 const boundary=Math.round(plan.lines[landscape?4:2].start*30)
 sample(Array.from({length:6},(_,i)=>boundary+i-3),k+'-cut',landscape?2:3)
 if(landscape)sample(Array.from({length:6},(_,i)=>Math.round(plan.lines[4].accent*30)+i),'wave-hand',2,'crop=1120:650:0:220,scale=480:-2')
 const report={id,streams:info.streams,identicalNarration:true,identicalMouthTimeline:true,lagMs:qa.windows.map(w=>w.lagMs),assets:Object.keys(plan.library)}
 console.log(report);fs.writeFileSync(dir+'board-qa.json',JSON.stringify(report,null,2))
}