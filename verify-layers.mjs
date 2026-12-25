import fs from 'node:fs'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
const read=f=>PNG.sync.read(fs.readFileSync(f))
const records=[]
for(let id=0;id<7;id++){
 const dir='public/rigs/'+id+'/'
 const {master,parts}=JSON.parse(fs.readFileSync(dir+'rig.json'))
 const original=read(dir+master)
 const bitmap=Buffer.alloc(original.data.length)
 let visible=0
 for(const {key,x,y} of parts){
 const layer=read(dir+key+'.png')
 for(let i=0;i<layer.width*layer.height;i++){
 if(!layer.data[4*i+3])continue
 const pos=((y+Math.floor(i/layer.width))*original.width+x+i%layer.width)*4
 if(bitmap[pos+3])throw Error(master+' overlapping '+key)
 bitmap.writeUInt32LE(layer.data.readUInt32LE(i*4),pos)
 visible++
 }
 }
 for(let y=0;y<original.height;y++)for(let x=450;x<2100;x++){
 const offset=4*(y*original.width+x)
 if(original.data[offset+3]&&original.data.readUInt32LE(offset)!==bitmap.readUInt32LE(offset))throw Error(master+' pixel mismatch')
 }
 const required=['head','neck','torso','jaw','mouth']
 for(const s of ['L','R'])for(const k of ['upperArm','forearm','wrist','hand','fingers','ankle','foot','eye','brow','shoulder','shin','thigh']){
 if(k==='shoulder'&&id===5&&s==='R'||k==='thigh'&&[1,5].includes(id)||k==='shin'&&id===5)continue
 required.push(k+s)
 }
 assert.deepEqual(parts.map(p=>p.key).sort(),required.sort())
 records.push({master,layers:parts.length,visible})
}
console.table(records)
fs.writeFileSync('layer-audit.json',JSON.stringify(records,null,2))
