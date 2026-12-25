import fs from 'node:fs'
import {createHash} from 'node:crypto'
const root='public/library/',registry={}
const hash=s=>createHash('sha256').update(s).digest('hex')
const prior=JSON.parse(fs.readFileSync('public/art/manifest.json'))
const anchors={glass:{rim:[.5,.05],grip:[.77,.52]},kettle:{handle:[.48,.17],spout:[.98,.45]},chair:{seat:[.5,.57]},table:{surface:[.5,.05]},bike:{front:[.854,.655],rear:[.146,.655]},bouquet:{grip:[.5,.79]},basket:{handle:[.5,.07]},fan:{axle:[.5,.348]},panel:{hinge:[.17,.5]}}
function add(id,key,category,adapt='',fn=s=>s,dimensions){
 const src=prior[key]&&['chai','cafe','jar','cup'].includes(key)?{...prior[key],source:'project:public/art/'+key+'.svg',license:'Project artwork',author:'Triple Circuit'}:JSON.parse(fs.readFileSync(root+key+'.svg.json'))
 const svg=fn(fs.readFileSync('public'+src.path,'utf8'))
 const path='/library/'+category+'/'+id+'.svg'
 fs.mkdirSync('public/library/'+category,{recursive:true})
 fs.writeFileSync('public'+path,svg)
 registry[id]={...src,id,name:id.replace(/([A-Z])/g,' $1'),category,path,dimensions:dimensions||src.dimensions,adapt,anchor:[.5,1],anchors:{base:[.5,1],...anchors[id]},sha256:hash(svg),original:src.path}
}
for(const key of ['chai','cafe'])add(key,key,'shops')
add('jar','jar','food');add('cup','cup','drinks')
for(const key of ['buildings/tower','buildings/signal','buildings/lamp','shops/store','shops/grocery','shops/market','vehicles/bike','nature/bouquet','nature/plant','nature/flowers','nature/bunch','nature/roses','household/basket','household/peeler','household/strainer','household/panel','household/fan','electronics/laptop','electronics/phone','electronics/computer','effects/cloud','food/biscuit','furniture/chair','drinks/kettle','backgrounds/park','backgrounds/road','backgrounds/office'])add(key.split('/')[1],key,key.split('/')[0])
add('carFront','vehicles/car','vehicles','Removed backdrop disc',s=>s.replace(/<circle[^>]+r="254.5"\/>/,''))
add('fruit','food/apple','food','Removed backdrop',s=>s.replace(/<circle[^>]+\/>/,''))
add('tableTop','furniture/worktable','furniture','Isolated wooden table and adjusted viewBox',s=>s.replace('0 0 511.99 511.99','0 192 512 278').split('<path style="fill:#5D9CEC;')[0]+'</svg>',[512,278])
add('teaGlass','drinks/glass','drinks','Recoloured water to tea and added rim and reflection from project glass',s=>{
 const original=fs.readFileSync('public/art/glass.svg','utf8')
 return s.replace('#98C8ED','#bd6129').replace('#7AB9E8','#884120').replace('63,160','57,94').replace('449,160','455,94').replaceAll('256,160','256,94').replace('0 0 512 512','0 -24 512 550').replace('</svg>','<svg x="0" y="-23" width="512" height="546" preserveAspectRatio="none" opacity=".59" viewBox="0 0 112 152">'+original.slice(original.indexOf('<defs>'))+'</svg>')
},[112,152])
registry.teaGlass.anchors=anchors.glass;registry.tableTop.anchors=anchors.table
add('florist','chai','shops','Shop shell and counter re-dressed for flowers',s=>s.split('\n').filter((_,i)=>i<9||i>17).join('\n').replace(/முருகன்[^<]*/,'மலர் வனம்').replace(/TEA[^<]*/,'JASMINE').replace(/VADAI[^<]*/,'ROSES').replaceAll('#155557','#334c42').replaceAll('#b8392a','#983755').replaceAll('#328178','#b27e77'))
add('studio','chai','backgrounds','Interior floor, brickwork and wainscot',s=>s.split('\n').slice(0,8).join('\n').replace('#328178','#9ab8bc')+'</g></svg>')
for(const id of ['earth','vision','solar','shelves','atlas'])add(id,'education/'+id,'education')
for(const a of Object.values(registry))if(a.license==='SVG Repo License')a.attribution='Optional credit to SVG Repo. No standalone resale.'
fs.writeFileSync(root+'registry.json',JSON.stringify(registry,null,2))
fs.writeFileSync('registry.json',JSON.stringify(registry,null,2))
