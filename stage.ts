import locks from './identity.json'
import {scenery} from './shop'
import {cinema} from './cinema'
import {direct,smooth} from './motion.mjs'
import {rig} from './skin'
import {dress} from './room'
import {Application,Container,Sprite,Texture,Graphics} from 'pixi.js'
import {gsap} from 'gsap'
import {eases} from 'animejs'
function canvas(w=300,h=480){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function backdrop(place:string){
 const c=canvas(1920,1600),g=c.getContext('2d')!
 function box(x:number,y:number,w:number,h:number,color:string,r=0){
 g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 const sky=g.createLinearGradient(0,0,0,1540)
 sky.addColorStop(0,place==='Bus stop'?'#82cdda':'#ffe2b2');sky.addColorStop(1,'#c58460')
 g.fillStyle=sky;g.fillRect(0,0,1920,1600)
 if(place==='Room'){
 box(535,282,840,900,'#a15c3c',12);box(555,302,800,860,'#fff3cf')
 box(580,328,750,800,'#93c7cb')
 for(let i=0;i<21;i++)box(580+i*34,650+90*Math.sin(i),62,420,'#679a89',31)
 box(941,305,30,840,'#ffedc3');box(550,657,807,25,'#ffedc3')
 for(const x of [430,1210])for(let j=0;j<6;j++)box(x+j*34,252,58,912,j%2?'#b96345':'#d68654',28)
 box(0,1110,1920,600,'#855045');box(0,1080,1920,38,'#ffcf90')
 box(270,1010,1390,340,'#4e7873',90)
 for(const x of [300,750,1200])box(x,1030,420,280,'#6f9b89',50)
 for(const x of [220,960,1700]){
 box(x-4,0,8,360,'#6e4335');box(x-96,330,192,100,'#af5732',48);box(x-87,397,174,39,'#fff1ad',20)
 const glow=g.createRadialGradient(x,426,5,x,426,250);glow.addColorStop(0,'#fff4bcaa');glow.addColorStop(1,'#fff0b000');g.fillStyle=glow;g.fillRect(x-250,176,500,500)
 }
 }else if(place==='College'){
 box(220,260,1480,890,'#835a3e');box(245,285,1430,835,'#255054')
 g.fillStyle='#fff9';g.font='italic 64px Georgia';g.fillText('V = IR       ∫ sin x dx       ω = 2πf',470,485)
 box(150,1110,1620,34,'#985630')
 }else{
 for(let i=0;i<12;i++)box(i*180,700+150*Math.sin(i),178,800,'#709599')
 box(0,230,1920,160,'#b94731');for(const x of [300,1420])box(x,390,58,1300,'#344959')
 box(740,430,440,120,'#175171',15);g.font='bold 68px Arial';g.fillStyle='white';g.fillText('21G   BUS',780,513)
 }
 return c
}
async function actor(id:number,quality=4){
 if(!Number.isInteger(id)||id<0||(id>5&&id!==7))throw Error('Unapproved character')
 const dir='/rigs/'+id+'/'
 async function locked(file:string){
 const r=await fetch(dir+file,{cache:'no-cache'})
 const bytes=await r.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 if(!r.ok||digest!==(locks[id] as any)[file])throw Error('Character artwork mismatch '+id+'/'+file)
 return bytes
 }
 const {parts,top,chin,eyes,gap,my,ax,ay,ex,ey,wx,wy,end,legs,seam,knee,ankle,foot}=JSON.parse(new TextDecoder().decode(await locked('rig.json')))
 const ratio=(chin-top)/75,w=Math.ceil(1660/ratio)
 // Assemble at native resolution before filtering, so cut edges share pixels.
 const arms=[canvas(1660,3840),canvas(1660,3840)]
 const original=canvas(1660,3840),ctx=original.getContext('2d')!
 await Promise.all(parts.map(async({key,x,y}:any)=>{
 const art=new Image();art.src=URL.createObjectURL(new Blob([await locked(key+'.png')],{type:'image/png'}));try{await art.decode()}finally{URL.revokeObjectURL(art.src)}
 const layer=/^(forearm|wrist|hand|fingers)/.test(key)?arms[key.endsWith('R')?1:0].getContext('2d')!:ctx
 layer.drawImage(art,x-450,y)
 }))
 const c=canvas(w*4,Math.ceil(3840*4/ratio)),g=c.getContext('2d')!
 g.imageSmoothingQuality='high'
 g.drawImage(original,0,0,1660*4/ratio,3840*4/ratio)
 return rig(id,[0,0,...[830,chin,ax-450,ay,ex-450,ey,830,my,eyes,gap,top].map(x=>x/ratio),w,75,(wx-450)/ratio,wy/ratio,end/ratio,legs/ratio,knee/ratio,ankle/ratio,foot/ratio],g.getImageData(0,0,c.width,c.height),seam,ratio,arms,quality)
}
export async function setup(job:any){
 const solo=job.study!==undefined
 const app=new Application(),portrait=job.vertical,W=solo?480:portrait?1080:1920,H=solo?480:portrait?1920:1080
 await app.init({width:W,height:H,preference:'canvas',autoStart:false,backgroundAlpha:job.cinema&&!solo?0:1})
 if(job.explain&&!solo){const b=await actor(job.cast[0],2);app.stage.addChild(b.root);const d=await (await import('./board')).director(app,b,job,W,H);(window as any).DirectorTimeline=d;return d}
 if(job.cinema&&!solo){const group=await Promise.all(job.cast.map((id:number)=>actor(id,2)));group.forEach(a=>app.stage.addChild(a.root));return cinema(app,group,job,W,H,await scenery(job))}
 const plate=backdrop(job.place)
 if(job.place==='Room')dress(plate.getContext('2d')!)
 const floor=plate.getContext('2d')!
 const wood=floor.createLinearGradient(0,1350,0,1600)
 wood.addColorStop(0,'#80503d');wood.addColorStop(1,'#cc946a')
 floor.fillStyle=wood;floor.fillRect(0,1350,1920,250)
 floor.fillStyle='#492c2744'
 for(const y of [1350,1394,1452,1524])floor.fillRect(0,y,1920,3)
 const scene=app.stage,bg=new Sprite(Texture.from(plate))
 scene.addChild(bg)
 const cast=await Promise.all((solo?[job.study]:job.cast as number[]).map(id=>actor(id)))
 const shots=job.lines.map((l:any,k:number)=>direct(l,job.place,k))
 const travel=shots.some((s:string)=>['Walk','Run','Sit','Stand up','Wave','Point'].includes(s))
 const shadows=cast.map(()=>scene.addChild(new Graphics().ellipse(0,0,160,18).fill({color:0x29181d,alpha:.14})))
 const seats=cast.map(()=>scene.addChild(new Graphics()
 .roundRect(-59,-118,118,13,4).fill(0x754631)
 .rect(-55,-106,9,106).rect(46,-106,9,106).fill(0x523228)
 .roundRect(-61,-129,122,16,6).fill(0x507774)))
 cast.forEach(a=>scene.addChild(a.root))
 const ease=gsap.parseEase('sine.inOut')
 function setTime(t:number){
 const line=job.lines.findLast((l:any)=>l.start<=t),beat=t-line.start
 const focus=solo?0:job.lines.reduce((s:number,l:any)=>l.shot!=='Close'?s:s+(l.actor===job.cast[0]?-1:1)*ease(Math.max(0,Math.min(1,(t-l.start+.6)/.85)))*ease(Math.max(0,Math.min(1,(l.start+l.duration+.2-t)/.85))),0)
 const zoom=1+.14*Math.abs(focus)+.025*ease(t/10)
 const spread=portrait?254:job.place==='Room'?362:450,pan=-spread*(portrait?.045:.29)*focus

 const wide=cast.length>2?1:job.fullBody||travel?1:solo?0:1-smooth((t-.45)/1.55)
 bg.anchor.set(.5);bg.position.set(W/2+pan*.36,H/2-(portrait?0:(solo?218:H*.206)*wide));bg.scale.set((portrait?1.23:1.07)*zoom)
 if(portrait){bg.scale.set(1.23*(1+.025*Math.abs(focus)));bg.y=H*.94-684*bg.scale.y}
 cast.forEach((a,i)=>{
 const id=solo?job.study:job.cast[i],frame=job.timeline?.[Math.round(t*30)]
 const active=frame?.actor===id
 const normal=portrait&&cast.length===2?H*.76/a.span:(portrait?245:231)/a.height*(portrait?1+.02*Math.abs(focus):zoom)
 const full=H*(portrait&&cast.length===2?.74:.862)/a.span
 const s=normal+(full-normal)*wide
 a.root.scale.set(s)
 const ground=H*.94
 const closeY=portrait&&cast.length===2?ground-a.bottom*s:H*(portrait?.311:.33)+(i?24:-10)*zoom
 a.root.position.set(W/2+pan+(i?1:-1)*spread*(portrait?1:zoom*(1-wide)+.81*wide),closeY+(ground-a.bottom*s-closeY)*wide)
 if(!solo&&cast.length!==2){
 const cols=Math.min(cast.length,portrait?2:4),rows=Math.ceil(cast.length/cols)
 const row=Math.floor(i/cols),count=Math.min(cols,cast.length-row*cols)
 a.root.x=W*((i%cols+.5)/count)
 if(rows>1||cast.length>2){
 const scale=Math.min(full/rows,W/cols/(a.span*.52))
 a.root.scale.set(scale);a.root.y=H*(row+.95)/rows-a.bottom*scale
 }
 }
 if(solo){a.root.x=240;if(!job.fullBody){a.root.scale.set(282/a.height);a.root.y=355}}
 shadows[i].position.set(a.root.x,a.root.y+a.bottom*a.root.scale.y-4)
 shadows[i].scale.set(a.root.scale.y*.55);shadows[i].visible=!solo||!!job.fullBody
 const pulse=(at:number,d:number)=>Math.exp(-(((t-at)/d)**2))
 const index=job.lines.indexOf(line)
 const laugh=job.reaction?.actor===id&&t>=job.reaction.start
 const previous=shots.slice(0,index).findLastIndex((v:string,j:number)=>job.lines[j].actor===id&&['Sit','Stand up'].includes(v))
 const sitting=previous>=0&&shots[previous]==='Sit'
 const action=laugh?'Laugh':shots[index]
 const phase=laugh?t-job.reaction.start:beat
 const duration=laugh?10-job.reaction.start:line.duration
 const center=(line.offset||0)+(line.endMs||duration*1000)*.00048
 const envelope=smooth(phase/.5)*smooth((duration-phase)/.48)
 let approach=0
 for(let j=0;j<=index;j++)if(job.lines[j].actor===id&&['Walk','Run'].includes(shots[j])){
 const stride=shots[j]==='Run'?10:6
 const span=job.lines[j].duration
 const p=Math.min(t-job.lines[j].start,span)
 approach+=(p-Math.sin(2*stride*p)/(2*stride))*(stride===10?.033:.017)
 }
 if(approach&&!job.isolated&&cast.length<=2){
 const growth=1+Math.min(.1,approach)
 a.root.scale.set(s*growth)
 a.root.y=ground+H*(growth-1)*.26-a.bottom*s*growth
 shadows[i].y=a.root.y+a.bottom*s*growth-4
 }
 const seat=seats[i]
 const seatIndex=shots.findIndex((v:string,j:number)=>job.lines[j].actor===id&&['Sit','Stand up'].includes(v)&&j>=index)
 seat.visible=(sitting||seatIndex===index||seatIndex===index+1)&&!['Run','Walk'].includes(action)
 seat.position.set(a.root.x,shadows[i].y+4);seat.scale.set(a.root.scale.x)
 const drive=laugh?envelope:line.actor!==id?0:envelope*(['Walk','Run','Wave','Cross arms'].includes(action)?1:pulse(line.start+center,.72)*.94+.06*pulse(line.start+center+.26,.3))
 const reaction=Math.max(0,...job.lines.map((l:any)=>l.actor===id?0:pulse(l.start+l.offset+l.endMs/1000+.08,.46)))
 a.update(t,line.actor===id||active||laugh,active?frame:null,phase,action,drive,reaction,line.expression,i?-1:1,sitting)
 }); app.render()
 return app.canvas.toDataURL('image/jpeg',.94).split(',')[1]
 }
 return {setTime,dispose:()=>app.destroy(true,{children:true,texture:true,textureSource:true})}
}



