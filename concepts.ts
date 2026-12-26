import {demonstrate} from './demonstrate'
import {renderDynamicBoard} from './layouts'
import {isBuiltinElement} from './elements'
// Board coordinates are independent of the export orientation.
const unit=(v:number)=>Math.min(1,Math.max(0,v))
const ease=(x:number)=>unit(x)**2*(3-2*unit(x))
export function illustrate({g,art,q,t,p,tau,blue,ink,orange,green,text,rect,path,dark}:any){
 if(demonstrate({g,art,q,t,p,text,rect,ink,blue,green,orange,dark}))return true
 if(q.image&&(!q.model||q.model==='dynamic')){
  g.save();g.globalAlpha*=1-ease((p-.28)*2.6);picture(q.image,600,430,330);caption(q.labels?.join(' • ')||q.heading);g.restore()
  if(Array.isArray(q.elements)&&q.elements.length){
   g.save();g.globalAlpha*=ease((p-.13)*3)
   renderDynamicBoard({g,art,t,p,tau,dark,ink,blue,orange,green,text,rect},q)
   g.restore()
  }
  return true
 }
 if(Array.isArray(q.elements)&&q.elements.length){
  if(renderDynamicBoard({g,art,t,p,tau,dark,ink,blue,orange,green,text,rect},q))return true
 }
 const type=q.type,prior=q.context||[],pi=Math.PI
 const has=(s:string)=>type===s||prior.includes(s)
 function disk(x:number,y:number,r:number,c:string|CanvasGradient){
 g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=c;g.fill()
 }
 function halo(x:number,y:number,r:number,col:string){
 const light=g.createRadialGradient(x,y,r*.15,x,y,r);light.addColorStop(0,col);light.addColorStop(1,col.slice(0,7)+'00');disk(x,y,r,light)
 }
 function picture(id:string,x:number,y:number,w:number){
 const im=art.get(id)
 if(!im)throw Error('Missing illustration '+id)
 g.save();g.translate(x,y)
 if(id==='earth'){g.beginPath();g.arc(0,0,w/2,0,2*pi);g.clip();w*=1.407}
 if(id==='vision'){
 g.beginPath();g.moveTo(-w*.49,0);g.bezierCurveTo(-w*.16,-w*.38,w*.16,-w*.38,w*.49,0)
 g.bezierCurveTo(w*.16,w*.38,-w*.16,w*.38,-w*.49,0);g.closePath();g.clip()
 }
 g.drawImage(im,-w/2,-w/2,w,w)
 if(id==='earth'){
 const shadow=g.createRadialGradient(-w*.11,-w*.12,w*.09,0,0,w*.36)
 shadow.addColorStop(0,'#ffffff35');shadow.addColorStop(.68,'#076c9b15');shadow.addColorStop(1,'#123e7199')
 disk(0,0,w*.36,shadow)
 }
 g.restore()
 }
 function beam(x:number,y:number,u:number,z:number,col:string,phase:number,reveal=1,weight=5){
 const a=Math.atan2(z-y,u-x),length=Math.hypot(u-x,z-y)*unit(reveal)
 if(length<1)return
 g.save();g.translate(x,y);g.rotate(a);g.strokeStyle=col;g.lineWidth=weight;g.lineCap='round';g.globalAlpha*=.73
 g.beginPath();g.moveTo(0,0);g.lineTo(length,0);g.stroke()
 if(length>45){g.beginPath();g.moveTo(length-13,-8);g.lineTo(length,0);g.lineTo(length-13,8);g.stroke()}
 const dot=length*(phase%1)
 halo(dot,0,weight*4,col+'9a');disk(dot,0,weight*1.64,col);disk(dot-1,-1,weight*.7,'#fff')
 g.restore()
 }
 function molecule(x:number,y:number,r:number,a:number){
 g.save();g.translate(x,y);g.rotate(a)
 for(const side of [-1,1]){
 const x=side*r*.8,h=g.createRadialGradient(x-r*.34,-r*.41,r*.1,x,0,r)
 h.addColorStop(0,'#ffffff');h.addColorStop(.33,'#a3cedd');h.addColorStop(1,'#23517b');disk(x,0,r,h)
 }
 g.restore()
 }
 function symbolSun(x:number,y:number,r:number){
 halo(x,y,r*1.8,'#ffb42eb0')
 g.save();g.translate(x,y);g.rotate(.04*t);picture('solar',0,0,r*2);g.restore()
 }
 function caption(s:string,color=blue){text(s,613,717,43,color,990)}
 if(q.model&&q.model!=='dynamic'){
 const f=(q.step+ease(p))/q.total,phase=f*pi*2
 const orbit=(x:number,y:number,r:number,col:string)=>{g.save();g.lineWidth=3;g.setLineDash([9,10]);g.strokeStyle=col;g.beginPath();g.arc(x,y,r,0,pi*2);g.stroke();g.restore()}
 if(q.model==='moon'){
 const a=phase-pi/2,x=616+178*Math.cos(a),y=446+178*Math.sin(a)
 orbit(616,446,178,blue);picture('earth',616,446,176)
 g.save();g.translate(x,y);g.rotate(a)
 const fill=g.createRadialGradient(-18,-14,4,0,0,51)
 fill.addColorStop(0,'#f6f3d8');fill.addColorStop(1,'#848997')
 disk(0,0,48,fill);disk(15,-15,11,'#9398a9');disk(6,22,7,'#a1a4ab');disk(-38,0,8,'#cd3411')
 beam(-52,0,-87,0,orange,t*.65);g.restore()
 text(tau?'பூமி':'Earth',304,434,39,ink,200);beam(380,436,526,441,green,t*.42)
 text(tau?'நிலவு':'Moon',957,425,40,ink,190)
 disk(957,485,12,'#cd3411')
 caption(tau?'ஒரு சுற்று • ஒரு சுழற்சி':'One orbit • one rotation')
 }else if(q.model==='mercury'){
 const x=600,y=446
 orbit(x,y,200,blue);orbit(x,y,103,orange);symbolSun(x,y,70)
 const a=phase*365/88
 disk(x+103*Math.cos(a),y+103*Math.sin(a),21,'#856450')
 picture('earth',x+200*Math.cos(phase),y+200*Math.sin(phase),70)
 text(tau?'புதன்':'Mercury',282,403,40,ink,204);disk(282,336,21,'#856450')
 text(tau?'88 நாட்கள்':'88 days',282,467,37,orange,212)
 picture('earth',963,336,72);text(tau?'பூமி':'Earth',963,409,40,ink,208)
 text(tau?'≈ 365 நாட்கள்':'≈ 365 days',963,470,35,blue,242)
 caption(tau?'சூரியனைச் சுற்றும் நேரம்':'Time around the Sun')
 }else if(q.model==='gps'){
 for(let i=0;i<4;i++){
 const x=252+i*238,y=324+28*Math.cos(t*.49+i)
 g.save();g.translate(x,y);g.rotate(.15*(i-1.5))
 rect(-71,-19,142,38,blue,6)
 for(let j=-3;j<4;j++)rect(j*19,-17,2,34,'#d6f1ff')
 rect(-21,-28,42,56,'#e8a641',6);disk(0,28,9,ink);g.restore()
 beam(x,y+38,606,549,i%2?green:blue,t*.75+i*.15,q.step?1:ease(3*p-i*.44),4)
 }
 picture('phone',606,580,145)
 caption(tau?'நேரம் → தூரம் → இருப்பிடம்':'Time → distance → position')
 }else{
 symbolSun(277,446,116);picture('earth',976,446,202)
 beam(390,446,875,446,orange,f,1,5)
 halo(390+485*f,446,44,'#ffcf11bb');disk(390+485*f,446,14,'#ffbd23')
 text(tau?'சூரியன்':'Sun',277,604,40,ink,220);text(tau?'பூமி':'Earth',976,604,40,ink,230)
 text(tau?'சுமார் எட்டு நிமிடங்கள்':'About eight minutes',610,301,43,blue,690)
 caption(tau?'கற்பனை நிகழ்வு':'Hypothetical change')
 }
 return true
 }
 if(q.group==='optics'){
 const waves=type==='wave',scattering=has('scatter')||has('contrast')||has('sky')||has('eye')
 const eye=has('eye')||type==='sky',prism=type==='spectrum'
 const globe=type!=='spectrum'&&(!waves||prior.length)
 const cloud=type==='sky'
 const sx=228,sy=346,cx=770,cy=416
 if(cloud||type==='sun'){
 const grad=g.createLinearGradient(0,234,0,670)
 grad.addColorStop(0,dark?'#3976bd80':'#68bdf780');grad.addColorStop(1,'#87dcff04')
 rect(112,228,1030,443,grad,47)
 }
 if(globe){
 const x=944,y=442,r=152
 halo(x,y,r*1.64,'#4dbafdce');disk(x,y,r+38,'#3eabff24')
 for(const z of [r+14,r+34]){
 g.strokeStyle=dark?'#8cd7ff':'#449ed4';g.lineWidth=2.2;g.beginPath();g.arc(x,y,z,0,2*pi);g.stroke()
 }
 picture('earth',x,y,2*r)
 if(type==='earth'||scattering)for(let j=0;j<13;j++){
 const a=j*2*pi/13+t*.008;if(scattering&&Math.cos(a)<-.91)continue;molecule(x+(r+24)*Math.cos(a),y+(r+24)*Math.sin(a),7.6,a+t*.28)
 }
 }
 if(!waves||prior.length)symbolSun(sx,prism?468:sy,105)
 if(prism){
 const colors=['#ec433c','#f88421','#e3ac16','#10a965','#187aff','#5836c6','#994bcf']
 // Normal incidence is avoided. Violet deviates most toward the base.
 const prismPath='M562 245L386 585H738Z'
 g.fillStyle='#93ddeb55';g.fill(new Path2D(prismPath))
 path(prismPath,ink,4)
 g.save();g.shadowColor='#245c94';g.shadowBlur=9
 beam(319,435,494,376,'#59738c',t,1,13)
 beam(319,435,494,376,'#ffffff',t,1,10);g.restore()
 colors.forEach((co,j)=>{
 const y=382+4*j,x=562+(y-245)*176/340
 beam(494,376,x,y,co,t*.8,ease((p-.09)*5),3.5)
 beam(x,y,1092,441+32*j,co,t*.78+j*.018,ease((p-.16-j*.012)*2.9),8)
 })
 caption(tau?'வெள்ளை ஒளி  •  பல நிறங்கள்':'White light  •  Many colours')
 return true
 }
 if(waves){
 if(prior.length)beam(322,350,746,395,'#eea722',t*.6)
 rect(116,424,1024,278,dark?'#132b43':'#edf5fc',36)
 for(let j=0;j<2;j++){
 const y=501+118*j,col=j?blue:dark?'#ff928a':'#cc393e'
 text(j?(tau?'நீலம்':'Blue'):(tau?'சிவப்பு':'Red'),267,y,39,col,218)
 g.save();g.beginPath();g.rect(466,427,618,265);g.clip()
 g.strokeStyle=col;g.lineWidth=6;g.beginPath()
 for(let x=0;x<694;x+=2)g.lineTo(466+x,y+39*Math.sin((x-t*87)*2*pi/(j?151:215)))
 g.stroke();g.restore()
 text(j?(tau?'குறுகியது':'short'):(tau?'நீண்டது':'long'),268,y+44,28,col,211)
 }
 return true
 }
 const start=scattering?cx-12:754
 beam(325,sy,start,scattering?cy:411,'#eca219',t*.84,1,7)
 if(type==='sun'||type==='earth'){
 for(const n of [-1,1])beam(320,sy+n*28,744,410+n*42,'#f2b635',t*.84+.28,1,3)
 if(type==='earth'){path('M598 544 Q691 599 798 561',blue,4);caption(tau?'பூமியைச் சுற்றியுள்ள காற்று':'Air surrounding Earth')}
 else caption(tau?'சூரிய ஒளி → பூமி':'Sunlight → Earth')
 return true
 }
 if(scattering){
 
 const strength=prior.includes('scatter')||type!=='scatter'?1:ease(p*2)
 const ends=[[568,254],[685,242],[810,302],[778,559],[670,614],[482,526],[552,424]]
 ends.forEach(([x,y],j)=>beam(cx,cy,x,y,blue,t*.84+j*.07,strength,4.8))
 if(type==='contrast'){beam(cx,cy,562,618,'#df3437',t*.84,1,2.6)}
 molecule(cx,cy,12,.51+.09*Math.sin(t))
 if(eye){
 const x=827,y=539
 disk(x,y,47,dark?'#16364b':'#fbfbf6');picture('vision',x,y,92)
 beam(cx+4,cy+12,x-9,y-24,blue,t*.93,1,7)
 if(type==='eye')caption(tau?'சிதறிய ஒளி → கண்':'Scattered light → eye')
 else caption(tau?'நீல ஒளி அதிகமாகச் சிதறுகிறது':'Blue light scatters more')
 }else caption(type==='contrast'?(tau?'நீலம் > சிவப்பு  •  சிதறல்':'Scattering  •  Blue > red'):(tau?'ஒளி பல திசைகளில் சிதறுகிறது':'Light scatters in many directions'))
 }
 return true
 }
 if(type==='orbit'){
 symbolSun(610,452,63)
 for(let k=0;k<8;k++){
 const r=104+46*k,a=k*2.6+t*.64*Math.pow(105/r,1.5)
 g.strokeStyle=dark?'#bdddf353':'#6d98b46b';g.lineWidth=2;g.beginPath();g.ellipse(610,452,r,r*.49,0,0,pi*2);g.stroke()
 const x=610+r*Math.cos(a),y=452+.49*r*Math.sin(a)
 if(k===2)picture('earth',x,y,42)
 else disk(x,y,[9,15,18,13,30,25,20,19][k],['#a3867b','#db9b51',blue,'#cb5328','#c7855a','#deab6c','#48aec0','#4475d7'][k])
 }
 caption(tau?'அளவுகள் தோராயமானவை':'Not to scale');return true
 }
 if(type==='map'){picture('atlas',600,443,417);caption(q.labels.join(' • '));return true}
 if(type==='timeline'||type==='flow'||type==='comparison'||type==='solution'||type==='puzzle'){
 const terms=q.labels.length?q.labels:[q.heading],n=terms.length
 const across=type==='comparison'
 if(across)path('M604 260V664',ink,3)
 for(let k=0;k<n;k++){
 const x=across?368+475*(k%2):190+(n===1?410:834*k/(n-1)),y=across?344+212*Math.floor(k/2):453
 const col=k%2?orange:blue
 if(!across&&k<n-1)beam(x+41,y,x+834/(n-1)-45,y,green,t*.63,ease(p*n-k+.4),4)
 const active=ease(p*n-k+.3)
 disk(x,y,31,col);text(String(k+1),x,y,33,dark?'#18303c':'#fff',45)
 text(terms[k],x,across?y+78:y+(k%2?98:-94),41,col,across?430:Math.min(310,1080/n),active)
 }
 if(type==='solution')path('M500 635l53 45 111-119',green,12)
 if(type==='puzzle')text('?',604,675,80,orange,120)
 return true
 }
 if(isBuiltinElement(type)&&renderDynamicBoard({g,art,t,p,tau,dark,ink,blue,orange,green,text,rect},q))return true
 return false
}
