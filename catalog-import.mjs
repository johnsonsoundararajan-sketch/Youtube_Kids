import fs from 'node:fs'
import {createHash} from 'node:crypto'
const origin='https://www.svgrepo.com'
export async function source(id,slug){
 if(!/^\d+\/[a-z0-9-]+$/.test(slug))throw Error('Invalid source')
 const url=origin+'/svg/'+slug
 const get=async u=>{const res=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(14000)})
 if(!res.ok)throw Error(String(res.status));return res.text()}
 const html=await get(url),license=html.match(/License: ([^<—]+) —/)?.[1]
 if(!['SVG Repo License','CC0 License','Public Domain'].includes(license))throw Error(license||'unconfirmed')
 const svg=(await get(origin+'/show/'+slug+'.svg')).replace(/^[\s\S]*?<svg /,'<svg ')
 const dims=svg.match(/viewBox="0(?:\.0+)?[ ,]+0(?:\.0+)?[ ,]+([\d.]+)[ ,]+([\d.]+)"/)
 if(!dims||!svg.startsWith('<svg ')||/<(?:script|image|foreignObject|use|a\s|animate|iframe)|\bon\w+=|href\s*=|url\(\s*[^#]|<!ENTITY|@import/i.test(svg))throw Error('unsupported')
 const colors=new Set(svg.match(/#[0-9a-f]{6}/ig)).size
 if(colors<(id==='education/solar'?2:id==='education/continents'?1:3))throw Error('monochrome')
 const path='/library/'+id+'.svg'
 const entry={id:id.split('/')[1],category:id.split('/')[0],source:url,license,licenseURL:origin+'/page/licensing/',dimensions:dims.slice(1).map(Number),style:'Illustrated colour vector',anchor:[.5,1],path,sha256:createHash('sha256').update(svg).digest('hex')}
 return {entry,svg,colors}
}
if(process.argv[1]?.endsWith('catalog-import.mjs')){
const queue=Object.entries(JSON.parse(fs.readFileSync(process.argv[2])))
async function worker(){
 while(queue.length){
 const [name,list]=queue.shift()
 for(const slug of list){
 try{
 const {entry,svg,colors}=await source(name,slug)
 fs.mkdirSync('public/library/'+entry.category,{recursive:true})
 fs.writeFileSync('public'+entry.path,svg)
 fs.writeFileSync('public'+entry.path+'.json',JSON.stringify(entry))
 console.log(name,slug,colors,svg.length);break
 }catch(e){console.log(slug,e.message)}
 }
 }
}
await Promise.all([worker(),worker(),worker()])
}
