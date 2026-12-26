import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import script from './recorded.json' with {type:'json'}
import {speakingActor} from './motion.mjs'
const base='http://127.0.0.1:'+(process.env.PORT||4183)
assert.equal(speakingActor(0,null,[0,1]),0)
assert.equal(speakingActor(0,{actor:1,key:'laugh'},[0,1]),1,'a reaction cue may speak over the closing dialogue scene')
assert.throws(()=>speakingActor(0,{actor:2,key:'laugh'},[0,1]),/Invalid body or speaker track/)
async function api(path,body){
 const r=await fetch(base+path,body?{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 const data=await r.json();if(data.error)throw Error(data.error);return data
}
const first={cast:[0,1],place:'Room',vertical:false,language:'Tamil',category:'Relationship comedy',duration:10,lines:script.map((text,i)=>({text,actor:i%2,action:'Auto',shot:i===1?'Close':'Two shot',expression:['curious','deadpan','delighted'][i]}))}
const second=fs.existsSync('test-story.json')?JSON.parse(fs.readFileSync('test-story.json')):{...first,place:'College',vertical:true,lines:[first.lines[1],first.lines[0],first.lines[2]]}
export async function run(body){
 const plan=await api('/plan',body)
 const {id}=await api('/jobs',{id:plan.id,approved:true})
 console.log(id)
 while((await api('/jobs/'+id)).progress!==100)await new Promise(r=>setTimeout(r,2000))
 const dir='renders/'+id+'/',result=JSON.parse(fs.readFileSync(dir+'verified.json'))
 assert.equal(result.id,id);assert.equal(result.audioHash,plan.audioHash)
 assert.equal(result.storyHash,plan.storyHash)
 const path=dir+result.filename
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path]))
 assert.equal(info.streams[0].width,body.vertical?1080:1920)
 assert.equal(+info.streams[0].nb_frames,300)
 const range=await fetch(base+'/film/'+id,{headers:{Range:'bytes=0-99'}})
 assert.equal(range.status,206)
 assert.equal((await range.arrayBuffer()).byteLength,100)
 return result
}
const a=process.argv.includes("--portrait-only")?JSON.parse(fs.readFileSync("v6-regression.json")).a:await run(first),b=await run(second)
for(const key of ['id','storyHash','audioHash','digest','filename'])assert.notEqual(a[key],b[key])
fs.writeFileSync('v6-regression.json',JSON.stringify({a,b},null,2))
console.log('PASS')
