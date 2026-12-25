import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {source} from './catalog-import.mjs'
import registry from './registry.json' with {type:'json'}
const digest=data=>createHash('sha256').update(data).digest('hex')
const valid=(path,hash)=>fs.existsSync(path)&&digest(fs.readFileSync(path))===hash
const pending=new Map()
async function recover(a){
 const files=['public','dist'].map(dir=>dir+a.path)
 if(files.every(p=>valid(p,a.sha256)))return
 let file=files.find(p=>valid(p,a.sha256))
 let data=file&&fs.readFileSync(file)
 if(!data&&valid('public'+a.original,a.sha256))data=fs.readFileSync('public'+a.original)
 if(!data&&a.source.startsWith('https://www.svgrepo.com/svg/')&&!a.adapt){
 const {entry,svg}=await source(a.category+'/'+a.id,a.source.split('/svg/')[1])
 if(entry.license===a.license&&entry.sha256===a.sha256)data=svg
 }
 if(!data||digest(data)!==a.sha256)throw Error('No verified replacement found')
 for(const path of files)if(!valid(path,a.sha256)){
 if(fs.existsSync(path))throw Error('Changed artwork at '+path+' requires review')
 fs.mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
 fs.writeFileSync(path,data,{flag:'wx'})
 }
}
export async function ensureAssets(list){
 await Promise.all(Object.keys(list).map(async id=>{
 const a=registry[id]
 if(!a||a.sha256!==list[id].sha256)throw Error('Unregistered or outdated artwork '+id)
 if(!pending.has(id))pending.set(id,recover(a).finally(()=>pending.delete(id)))
 try{await pending.get(id)}catch(e){throw Error('Missing licensed artwork '+id+' ('+a.path+'). '+e.message)}
 }))
}
