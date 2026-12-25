import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const dir='rig-check/v10/'
const names=['John','Ram','Siva','Priyanka','Meera','Senior']
const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]))
const reports=[]
for(const name of names)for(const k of 'ABCD'){
 const src=dir+name+'-'+k
 if(!fs.existsSync(src+'.json')&&process.argv.includes('partial'))continue
 const a=JSON.parse(fs.readFileSync(src+'.json'))
 const v=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',src+'.mp4'])).streams[0]
 assert.ok(+v.nb_frames===150&&+v.duration===5&&v.width===1280&&v.height===720&&v.codec_name==='h264')
 assert.equal(a.length,150)
 let planted=0,grip=0,elbow=0,wrist=0,heel=0
 for(let i=1;i<a.length;i++)for(let j=0;j<2;j++){
 const l=a[i].limbs[j],p=a[i-1].limbs[j],delta=n=>distance(l.points[n],p.points[n])
 if(l.contact&&p.contact)planted=Math.max(planted,delta(6))
 if(a[i].attached&&j===1)grip=Math.max(grip,distance(a[i].attached,l.target))
 elbow=Math.max(elbow,delta(1));wrist=Math.max(wrist,delta(2));heel=Math.max(heel,delta(6))
 assert.ok(l.bend<=2.48+.0001)
 }
 if(k==='C')assert.ok(a.some(f=>f.state==='Sip')&&!a[0].attached&&!a.at(-1).attached)
 if(k==='D')assert.ok(a[0].seat===0&&a.at(-1).seat===1&&a.filter(f=>f.seat>0&&f.seat<1).length>=20)
 reports.push({name,k,planted:+planted.toFixed(3),grip:+grip.toFixed(2),elbow:+elbow.toFixed(2),wrist:+wrist.toFixed(2),heel:+heel.toFixed(2)})
}
console.table(reports)
assert.ok(reports.every(r=>r.planted<.01&&r.grip<5&&r.elbow<32&&r.wrist<40&&r.heel<36),'Review contact or frame discontinuity')
if(reports.length===24)fs.writeFileSync(dir+'metrics.json',JSON.stringify(reports,null,2))
