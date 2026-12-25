import fs from 'node:fs'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:4185'
async function api(path,b){const r=await fetch(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(b)});const data=await r.json();if(data.error)throw Error(data.error);return data}
const ids=[]
for(const category of ['Interesting Facts','Science','Technology','What If?']){
 const e=await api('/bilingual',{category,duration:15,cast:[7],vertical:category==='Technology'})
 ids.push(e.id);fs.writeFileSync('rig-check/v4.json',JSON.stringify(ids))
 const [a,b]=await Promise.all([1,2].map(()=>api('/episode',{id:e.id,theme:'Warm',engine:'piper',request:crypto.randomUUID()})))
 assert.equal(a.generation,b.generation)
 for(const k of ['Tamil','English'])assert.equal(a.variants[k].id,b.variants[k].id)
 assert.notEqual(a.variants.Tamil.id,a.variants.English.id)
 console.log(category,e.id,a.generation)
}