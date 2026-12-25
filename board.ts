import {studio} from './classroom'
import {illustrate} from './concepts'
import rough from 'roughjs'
import katex from 'katex'
import {pie,arc,line} from 'd3-shape'
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const smooth=(n:number)=>clamp(n)**2*(3-2*clamp(n))
export async function director(app:any,b:any,job:any,W:number,H:number){
 const pictures=new Map<string,HTMLImageElement>()
 for(const a of Object.values(job.library) as any[]){
 const r=await fetch(a.path,{cache:'no-store'}),bytes=await r.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(hash!==a.sha256)throw Error('Changed educational artwork '+a.id)
 const im=new Image();im.src=URL.createObjectURL(new Blob([bytes],{type:'image/svg+xml'}))
 try{await im.decode();pictures.set(a.id,im)}finally{URL.revokeObjectURL(im.src)}
 }
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
 const g=canvas.getContext('2d',{willReadFrequently:true})!,v=job.vertical
 const [paper,ink,blue,orange,green]=({Green:['#123d36','#fffbe5','#80dfff','#ffbd6d','#b6ed85'],Black:['#22242c','#fffcec','#81cffb','#ffb17a','#99eda9'],Blueprint:['#123769','#fff','#86ebff','#ffc67b','#9bffca']} as any)[job.explain.theme]||['#faf8ef','#192d3b','#1662d5','#ce521c','#108264']
 const gen=rough.generator(),cache=new Map<string,any>(),math=new Map<string,Element>()
 const BW=v?924:1324,BH=v?782:856,X=v?43:544,Y=v?181:66
 function draw(node:any){
 if(!node.visible||!node.renderable)return
 g.save();node.updateLocalTransform();const m=node.localTransform;g.transform(m.a,m.b,m.c,m.d,m.tx,m.ty)
 if(node.texture)g.drawImage(node.texture.source.resource,0,0)
 for(const c of node.children||[])draw(c)
 g.restore()
 }
 function rect(x:number,y:number,w:number,h:number,color:string,r=0){
 g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function text(s:string,x:number,y:number,size:number,color=ink,width=1000,p=1){
 g.save();g.font='bold '+size+'px "Nirmala UI", "Segoe UI",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color
 if(g.measureText(s).width>width)g.font='bold '+Math.max(21,size*width/g.measureText(s).width)+'px Nirmala UI, Segoe UI,sans-serif';g.globalAlpha*=smooth(p*2.5);g.fillText(s,x,y,width);g.restore()
 }
 const room=document.createElement('canvas');room.width=W;room.height=H
 const c=room.getContext('2d')!
 studio(c,X,Y,BW,BH,paper,job.explain.theme,pictures)
 for(let j=1;j<48000;j++){c.fillStyle=j%2?'#00000009':'#ffffff0a';c.fillRect(X+j*4637%BW,Y+((j*j*13+j*457)%BH),1.5,1)}
 if(job.explain.theme==='Blueprint'){c.fillStyle='#ffffff13';for(let x=0;x<BW;x+=40)c.fillRect(X+x,Y,1,BH);for(let y=0;y<BH;y+=40)c.fillRect(X,Y+y,BW,1)}
 function setTime(t:number){
 const frame=Math.round(t*30),i=job.lines.findLastIndex((l:any)=>Math.round(l.start*30)<=frame),l=job.lines[Math.max(0,i)],q=l.board
 const p=clamp((t-l.boardStart)/Math.max(.2,l.boardEnd-l.boardStart)),beat=t-l.start
 g.drawImage(room,0,0)
 rect(X+BW*.63,Y+BH+5,246,13,'#57341f',5)
 for(let j=0;j<2;j++)rect(X+BW*.65+106*j,Y+BH-12,91,17,j?orange:blue,7)
 g.save();g.translate(X,Y);g.beginPath();g.rect(0,0,BW,BH);g.clip()
 g.scale(BW/1200,BH/800)
 const type=q.type,labels=q.labels,values=q.values
 let nib:any,strokes:any[]=[]
 function path(d:string,color=ink,w=6){strokes.push({d,color,w})}
 function circle(x:number,y:number,r:number,col:string,w=6){path('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(r*2)+' 0a'+r+' '+r+' 0 1 0 '+(-r*2)+' 0',col,w)}
 function arrow(x:number,y:number,u:number,z:number,col=blue){
 const a=Math.atan2(z-y,u-x)
 path('M'+x+' '+y+'L'+u+' '+z+'l'+(-22*Math.cos(a-.55))+' '+(-22*Math.sin(a-.55))+'M'+u+' '+z+'l'+(-22*Math.cos(a+.55))+' '+(-22*Math.sin(a+.55)),col)
 }
 const tau=job.language==='Tamil'
 text('TRIPLE CIRCUIT   /   EXPLAINS',247,51,24,green,432)
 text(String(i+1).padStart(2,'0')+'   /   '+job.lines.length,1045,61,25,ink,175)
 text(q.heading,600,153,v?60:56,ink,1070,1)
 path('M368 210Q590 217 830 206',orange,5)
 const tag=(s:string,x=600,y=705,col=blue,w=875)=>text(s,x,y,43,col,w,(p-.54)*4)
 if(!v){g.translate(144,0);g.scale(.87,1)}
 const illustrated=illustrate({g,art:pictures,q,t,p,tau,blue,ink,orange,green,text,rect,path,dark:paper!=='#faf8ef'})
 if(!illustrated)switch(type){
 case 'triangle':case 'double':case 'rectangle':
 path('M322 300L322 590L874 590Z',blue,9)
 if(type==='double'){
 const a=Math.PI*(1-smooth((p-.34)/.52))
 g.save();g.translate(598,445);g.rotate(a);g.translate(-598,-445)
 g.fillStyle=orange;g.globalAlpha=.24*smooth((p-.26)*8);g.fill(new Path2D('M322 300H874V590Z'))
 g.globalAlpha=smooth((p-.26)*8);g.lineWidth=7;g.strokeStyle=orange;g.stroke(new Path2D('M322 300H874V590Z'));g.restore()
 }else if(type==='rectangle'){
 g.fillStyle=orange;g.globalAlpha=.24;g.fill(new Path2D('M322 300H874V590Z'));g.globalAlpha=1;g.lineWidth=7;g.strokeStyle=orange;g.stroke(new Path2D('M322 300H874V590Z'))
 path('M322 346H368V300M829 590V545H874',green,5);tag('b × h',596,729,green)
 }
 if(type==='triangle'){tag('b',600,636,blue);tag('h',263,454,blue)}else{text('b',600,636,43,blue);text('h',263,454,43,blue)}
 break
 case 'equation':{
 if(!math.has(q.formula)){
 const div=document.createElement('div')
 div.innerHTML=katex.renderToString(q.formula,{output:'mathml',throwOnError:false,trust:false,maxExpand:100})
 div.querySelector('annotation')?.remove()
 math.set(q.formula,div.querySelector('math')||div)
 }
 function formula(el:Element,x:number,y:number,size:number,paint:boolean):number{
 const ch=Array.from(el.children)
 if(el.localName==='mfrac'){
 const w=Math.max(...ch.map(c=>formula(c,0,0,size*.77,false)))+42
 if(paint){path('M'+x+' '+y+'h'+w,blue,7);ch.forEach((c,j)=>formula(c,x+(w-formula(c,0,0,size*.77,false))/2,y+(j?1:-1)*size*.72,size*.77,true))}
 return w
 }
 if(!ch.length){const s=el.textContent||'';g.font='bold '+size+'px Georgia';const w=g.measureText(s).width+size*.18
 if(paint)text(s,x+w/2,y,size,ink,w,(p-.12)*2)
 return w}
 let w=0;ch.forEach((c,k)=>{const power=k===1&&['msup','msub'].includes(el.localName);w+=formula(c,x+w,y+(power?(el.localName==='msup'?-.53:.53)*size:0),power?size*.55:size,paint)})
 return w
 }
 const root=math.get(q.formula)!,size=Math.min(114,1010/formula(root,0,0,100,false)*100)
 formula(root,600-formula(root,0,0,size,false)/2,445,size,true)
 if(q.formula.includes('bh')||q.formula.includes('b h'))tag(tau?'அடிப்பக்கம் × உயரம் ÷ 2':'Base × height ÷ 2')
 break}
 case 'experiment':path('M520 289V411L399 621Q389 656 427 656H768Q802 656 790 621L670 411V289M490 289H700');path('M478 514Q535 494 602 514T724 514',blue,10);tag(labels[0]||'',600,595);break
 case 'force':path('M478 404H714V608H478ZM229 614H988');arrow(599,398,599,260);arrow(721,508,960,508,orange);tag(labels[0]||'',600,505);break
 case 'bar':case 'line':case 'pie':{
 const pts=values.map((n:number,k:number)=>[215+770*k/Math.max(1,values.length-1),618-n/Math.max(...values)*310])
 if(type==='pie'){const a=arc().innerRadius(0).outerRadius(177);pie()(values).forEach((d:any,k:number)=>{g.save();g.translate(600,434);g.fillStyle=[blue,orange,green,ink][k];g.fill(new Path2D(a({...d,endAngle:d.startAngle+(d.endAngle-d.startAngle)*smooth(p*1.5)})!));g.restore()})}
 else{path('M119 270V620H1100');if(type==='line')path(line()(pts)!,blue,8);else pts.forEach(([x,y]:number[])=>path('M'+x+' 611V'+y,blue,52))}
 labels.forEach((s:string,k:number)=>tag(s+' '+values[k],(k+.5)*1200/values.length,706,type==='pie'?[blue,orange,green,ink][k]:ink,251));break}
 default:{
 if(q.image){
 g.save();g.globalAlpha=smooth(p*3);g.drawImage(pictures.get(q.image)!,434+(['bike','carFront'].includes(q.image)?(p-.5)*680:0),259,332,332);g.restore()
 tag(labels.join('  '),600,673,blue,1020);break
 }
 if(type!=='highlight'){
 console.error('[TripleCircuit:Board] Unsupported educational element or diagram type:',type,q.elements)
 throw Error('Unsupported educational element: '+type)
 }
 const terms=labels.length?labels:[q.heading]
 terms.forEach((s:string,k:number)=>text(s,355+(k%2)*494,359+Math.floor(k/2)*180,51,k%2?orange:blue,455,(p-.12*k)*4+.18))
 path('M273 645Q619 630 948 645',green,8)
 }}
 strokes.forEach(({d,color,w},k)=>{
 const u=k===0&&i>0||k===1&&q.group==='geometry'&&q.context?.length?1:clamp((p+.03)*1.28*strokes.length-k)
 if(!u)return
 let obj=cache.get(d)
 if(!obj){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','path')
 const data=gen.toPaths(gen.path(d,{seed:817+k,roughness:.65,disableMultiStroke:true,preserveVertices:true}))[0]?.d||d
 svg.setAttribute('d',data);const length=svg.getTotalLength()
 svg.setAttribute('stroke-dasharray',String(length))
 obj={svg,length,path:new Path2D(data)};cache.set(d,obj)
 }
 const {svg,length,path:shape}=obj
 svg.setAttribute('stroke-dashoffset',String((1-u)*length))
 g.save();g.lineCap=g.lineJoin='round';g.lineWidth=w;g.strokeStyle=color
 if(u<1){g.setLineDash([length,length]);g.lineDashOffset=Number(svg.getAttribute('stroke-dashoffset'));nib=svg.getPointAtLength(length*u)}
 g.stroke(shape);g.restore()
 })
 if(nib){g.save();g.translate(nib.x,nib.y);g.rotate(nib.y<300?1.63:.65);rect(-7,-79,14,80,'#24313a',6);rect(-9,-68,18,48,'#e9bf78',4);g.restore()}
 g.restore()
 const s=(v?832:1585)/b.span,x=v?421:253,floor=v?1870:1692
 g.fillStyle='#15232855';g.beginPath();g.ellipse(x,floor-4,178,20,0,0,7);g.fill()
 b.root.position.set(x,floor-b.bottom*s);b.root.scale.set(s)
 const drive=smooth(beat/.52)*smooth((l.end-t)/.46)*(.39+.61*Math.exp(-(((t-l.accent)/.64)**2)))
 const body={seat:0,lean:0,roll:0,fixed:true,nod:0,smile:0,step:false,gait:null,transition:false}
 const targets:any[]=[]
 const pose=q.gesture||l.handGesture,pointing=pose==="Point",count=pose==="Count"
 const blend=smooth(beat/.6)*smooth((l.end-t)/.63)
 const [tx,ty]=l.pointingTarget
 const ax=x+66*s,ay=floor-b.bottom*s+78*s
 const direction=Math.max(-1.14,Math.min(.46,Math.atan2(Y+BH*ty-ay,X+BW*tx-ax)))
 const lift=pointing?direction-.09*drive:count?-.93-.19*drive:pose==='Question'?-.36-.45*drive:pose==='Conclusion'?-.55+.48*drive:-.22-.28*drive
 const reach=(pointing?38:count?30:pose==='Question'?28:32)+4*drive
 const amount=pose==='Rest'?0:blend*(.86+.14*drive)
 if(amount>0)targets[1]=[b.hx+66+reach*Math.cos(lift),b.hy+78+reach*Math.sin(lift),0,0,0,1,amount,pointing?1:count?q.count:0,pointing?0:pose==='Conclusion'?.31:pose==='Question'?-.21:.08]
 b.update(t,true,job.timeline[frame],beat,pose==='Rest'?'Stand':pointing?'Point':'Ask',pose==='Rest'?0:drive,0,l.expression,1,false,targets,0,body)
 draw(b.root)
 return canvas.toDataURL('image/jpeg',.94).split(',')[1]
 }
 return {setTime,dispose:()=>app.destroy(true,{children:true,texture:true,textureSource:true})}
}
