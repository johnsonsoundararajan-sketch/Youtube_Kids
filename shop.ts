import {smooth} from './motion.mjs'
import manifest from './registry.json'
import {resolveScene} from './library.mjs'
import {layers} from './library-stage'
export async function scenery(job:any){
 const used=new Set<string>()
 const assets=new class extends Map<string,HTMLImageElement>{
 used=used
 get(id:string){used.add(id);return super.get(id)}
 }()
 const needed=new Set<string>()
 for(const l of job.lines){
 const spec=resolveScene(l)
 if(job.library){
 for(const id of spec.assets)if(job.library[id]?.sha256!==spec.artwork[id]||l.artwork?.[id]!==spec.artwork[id])throw Error('Artwork changed for '+id)
 }
 Object.assign(l,spec)
 for(const id of spec.assets)needed.add(id)
 }
 await Promise.all([...needed].map(async key=>{
 const entry=(manifest as any)[key]
 const res=await fetch(entry.path,{cache:'no-store'})
 const data=await res.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
 if(!res.ok||hash!==entry.sha256)throw Error('Missing or changed artwork '+key)
 const img=new Image();img.src=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}))
 try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
 assets.set(key,img)
 }))
 return assets
}
export function shop(g:CanvasRenderingContext2D,assets:Map<string,HTMLImageElement>){
 let background:HTMLCanvasElement|undefined,previous=''
 function stamp(key:string,x:number,y:number,w:number,angle=0,ctx=g){
 const art=assets.get(key)
 if(!art)throw Error('Missing '+key+' artwork')
 const [width,height]=(manifest as any)[key].dimensions,h=w*height/width
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(art,-w/2,-h,w,h);ctx.restore()
 }
 const extra=layers(g,assets,stamp)
 function set(key:string,t:number){
 if(!background||key!==previous){
 previous=key;background=document.createElement('canvas');background.width=1920;background.height=1080
 const c=background.getContext('2d')!
 c.drawImage(assets.get(key)!,0,0)
 for(const x of [145,618,1136,1708]){
 stamp('jar',x,568,92,0,c);stamp('jar',x+87,567,78,0,c)
 stamp('plant',x+194,561,127,0,c)}
 for(let j=0;j<8;j++)stamp('biscuit',544+j*112,376,75,0,c)
 stamp('kettle',940,578,225,0,c)
 const shade=c.createLinearGradient(0,157,0,1080)
 shade.addColorStop(0,'#2135362b');shade.addColorStop(.4,'#25213148');shade.addColorStop(1,'#50222909');c.fillStyle=shade;c.fillRect(0,161,1920,919)
 }
 g.fillStyle='#24403e';g.fillRect(-1200,-700,4200,2700)
 g.fillStyle='#c69365';g.fillRect(-1200,830,4200,1200)
 g.drawImage(background,0,0);extra.fan(t,1340,233,163)
 for(const x of [830,845])steam(x,444,t)
 }
 function steam(x:number,y:number,t:number){
 g.save();g.lineWidth=4;g.strokeStyle='#fff6da80'
 g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+18*Math.sin(t*3),y-27,x-19*Math.sin(t*2),y-42,x+7*Math.cos(t*4),y-68);g.stroke();g.restore()
 }
 function furniture(q:any,chair:boolean){
 const {x,s,y,person:b}=q,floor=y+b.bottom*s
 if(chair){g.save();g.translate(x,floor);g.scale(.88,1.12);stamp('chair',0,0,440);g.restore()}
 }
 function service(l:any,people:any[],held:any,t:number,p:number){
 const coffee=l.asset==='cafe',k=coffee?'cup':'teaGlass'
 if(people.length===1)for(const x of [320,1600]){
 furniture({x,y:990,s:1,person:{bottom:0}},true)
 stamp('tableTop',x,1000,490);stamp(k,x-90,756,65);stamp(k,x+37,756,65)
 }
 for(const q of people){
 const {x,y,s,person:b}=q
 if(l.walk&&!q.arrive)continue
 const tableY=652
 g.save();g.translate(x,1019);g.scale(.76,1);stamp('tableTop',0,0,678);g.restore()
 stamp('biscuit',x-38*s,tableY+18,25*s)
 const take=l.sip&&jobActor(l,q)
 const w=(coffee?38:23)*s
 const amount=take?smooth((p-.20)/.21)*smooth((.80-p)/.21):0
 const A=take?smooth((p-.18)/.02)*smooth((.82-p)/.02):0
 const xx=x+52*s,yy=tableY+18
 let px=xx,py=yy
 if(take&&held){
 px=xx+(held.x-xx)*A
 py=yy+(held.y+15*s-yy)*A
 }
 const angle=amount*-.46
 stamp(k,px,py,w,angle)
 if(take&&held&&A>.15){
 g.save();g.translate(px,py);g.rotate(angle)
 const fingers=held.digits
 if(fingers){
 g.translate(w*.33,-s*10)
 g.rotate(Math.PI*.47)
 g.drawImage(fingers,300,0,280,fingers.height,-s*13,-s*5,s*26,s*16)
 }
 g.restore()
 }
 if(!take||amount<.05)steam(px,py-w*1.27,t+q.i)
 }
 stamp('kettle',people.length===1?495:136,people.length===1?752:1054,people.length===1?145:210);stamp('plant',1804,1065,220)
 }
 function jobActor(l:any,q:any){return l.characters[q.i]===l.owner}
 return {...extra,set,stamp,service,furniture}
}
