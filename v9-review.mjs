import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [before,id]=process.argv.slice(2)
const read=i=>JSON.parse(fs.readFileSync('renders/'+i+'/manifest.json'))
const a=read(before),b=read(id)
const file='renders/'+id+'/triple-circuit-'+id+'.mp4'
assert.equal(a.audioHash,b.audioHash)
assert.deepEqual(a.lines.map(l=>[l.text,l.actor,l.frames]),b.lines.map(l=>[l.text,l.actor,l.frames]))
for(const l of b.lines){
 const frames=b.timeline.slice(Math.round(l.start*30),Math.round(l.start*30)+l.frames)
 assert.ok(frames.some(f=>f?.energy>0))
 assert.ok(frames.every(f=>!f||f.actor===l.actor))
 if(l.sip)assert.notEqual(l.actor,l.owner)
}
const sample=(name,filter)=>execFileSync('ffmpeg',['-v','error','-y','-i',file,'-vf',filter,'-frames:v','1','rig-check/'+name+'.jpg'])
for(const [i,x,y] of [[4,960,400],[5,1470,380],[6,960,462]]){
 const l=b.lines[i],start=Math.round(l.start*30)
 const frames=Array.from({length:l.frames},(_,j)=>start+j)
 const open=frames.filter(n=>b.timeline[n]?.key==='A').sort((n,m)=>b.timeline[m].energy-b.timeline[n].energy)[0]??frames.find(n=>b.timeline[n]?.energy>.5)
 const closed=frames.find(n=>b.timeline[n]?.key==='MBP')??frames.at(-2)
 const pair=[open,closed].sort((n,m)=>n-m)
 console.log(l.actor,pair.map(n=>[n,b.timeline[n]?.key||'rest']))
 sample('mouth'+i,'select=eq(n\\,'+pair[0]+')+eq(n\\,'+pair[1]+'),crop=300:250:'+ (x-150)+':'+(y-125)+',tile=2x1')
}
sample('lift-final','trim=start=10.53:end=11.53,setpts=PTS-STARTPTS,scale=960:540,crop=440:420:280:90,scale=120:-2,tile=6x5')
