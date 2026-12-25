import {PNG} from 'pngjs'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {block} from './acting.mjs'
import {directStory} from './direction.mjs'
const locks=JSON.parse(fs.readFileSync('identity.json'))
for(const [id,files] of locks.entries()){
 const d='public/rigs/'+id+'/'
 const {master,parts}=JSON.parse(fs.readFileSync(d+'rig.json'))
 const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
 for(const [name,value] of Object.entries(files))assert.equal(digest(d+name),value)
 const source=process.env.USERPROFILE+'/Downloads/'+master
 if(fs.existsSync(source))assert.equal(digest(source),files[master])
 const im=PNG.sync.read(fs.readFileSync(d+master))
 let count=0
 for(const {key,x,y} of parts){
 const p=PNG.sync.read(fs.readFileSync(d+key+'.png'))
 for(let k=0;k<p.width*p.height;k++)if(p.data[k*4+3]){
 const j=((y+Math.floor(k/p.width))*im.width+x+k%p.width)*4
 if(im.data.readUInt32LE(j)!==p.data.readUInt32LE(k*4))throw Error(master+' differs at '+key)
 im.data[j+3]=0;count++
 }
 }
 for(let y=0;y<im.height;y++)for(let x=450;x<2100;x++)if(im.data[(y*im.width+x)*4+3])throw Error('Missing pixels in '+master)
 console.log(master,parts.length,count)
}
function direct(texts){
 const lines=texts.map((text,i)=>({text,actor:i%2?2:0,action:'Auto',duration:3,offset:0,sceneId:'test-'+(i+1)}))
 const plan={id:'test',cast:[0,2],place:'Tea shop',lines}
 directStory(plan,structuredClone(lines));block(plan)
 return lines
}
const steps=direct(["Let's sit down","Stand up","I drink my tea","How does it taste?"])
assert.deepEqual(steps[0].acting.entering,[0,2])
assert.deepEqual(steps[1].acting.leaving,[2])
assert.ok(!steps[2].sip&&steps[3].sip&&steps[3].owner===0)
assert.throws(()=>direct(['I drink my tea']),/listener beat/)
console.log('Seat, rise and sip scheduling passed')
