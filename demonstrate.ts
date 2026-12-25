import {crossings,bridgeState} from './bridge-steps.mjs'
// Shared, seekable demonstrations in board coordinates.
export function demonstrate({g,q,p,t,text,rect,ink,blue,green,orange,art,dark}:any){
 const k=q.step,white=dark?'#142f42':'#ffffff',light=dark?'#23485a':'#e9f3fc'
 const clamp=(x:number)=>Math.min(1,Math.max(0,x))
 const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
 const u=smooth((p-.04)/.79)
 function line(d:string,c:string,w=5,fill='',progress=1){
 g.save();g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.lineWidth=w
 const shape=new Path2D(d)
 if(fill){g.fillStyle=fill;g.fill(shape)}
 if(progress<1){const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',d);const n=svg.getTotalLength();g.setLineDash([n,n]);g.lineDashOffset=n*(1-progress)}
 g.stroke(shape);g.restore()
 }
 function arrow(x:number,y:number,X:number,Y:number,c:string,a=1){
 if(a<=0)return
 const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)*a
 g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx))
 line('M0 0H'+L,c,7);if(L>26)line('M'+(L-17)+' -12l17 12 -17 12',c,7)
 rect((t*.72%1)*L-6,-6,12,12,c,6);g.restore()
 }
 const label=(s:string,c=blue)=>text(s,630,711,43,c,896)
 g.save()
 if(q.type==='flight'){
 if(k<2||k>=6){
 const x=k<2?540+150*(k+u)/2:626
 g.translate(x,454)
 g.scale(.82,.82)
 if(k<6)for(let j=0;j<3;j++)line('M'+(-330-60*((t+j*.23)%1))+' '+(j*33-38)+'h72',blue,4)
 line('M-236 0L-292 -118H-246L-133 -42H141Q202 -42 234 -10Q300 20 212 38H-106Q-212 33 -257 8Z',ink,6,white)
 line('M-228 6H249Q241 26 174 30H-156Z',blue,3,blue)
 line('M173 -34L207 -31L232 -10H183Z',ink,3,ink)
 for(let i=-4;i<5;i++)rect(i*32,-23,17,16,ink,6)
 line('M-43 0L-162 103H-96L77 1',ink,5,light)
 rect(-70,45,111,42,orange,18);rect(20,48,22,36,ink,13)
 if(k>=1){arrow(286,0,470,0,green,k===1?u:1);text('உந்துதல்',369,-51,39,green,190)}
 if(k>=6){
 arrow(0,-74,0,-228,blue);arrow(0,74,0,228,orange)
 arrow(-292,0,-476,0,orange,k===6?u:1)
 text('தடை',-392,-51,39,orange,150);text('எடை',87,191,40,orange);text('தூக்கு விசை',165,-200,40,blue)
 }
 g.restore();label(['விசைகள் எப்படி வேலை செய்கின்றன?','இயந்திரம் → உந்துதல்','','','','','மேல் • கீழ் • முன் • பின்','தூக்கு விசை = எடை     /     உந்துதல் = தடை'][k]);return true
 }
 // Wing nose at right, relative airflow moves left.
 const turn=k===2?0:k===3?u:1
 if(k<4)for(let j=-2;j<=2;j++){
 if(!j)continue
 const y=435+j*64
 const bend=j<0?-54:34
 const d='M1110 '+y+' C880 '+y+' 890 '+(y+bend)+' 715 '+(y+bend)+' S390 '+(y+turn*70)+' 184 '+(y+turn*90)
 line(d,blue,3,'',k===2?smooth(p*2):1)
 const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',d)
 for(let a=0;a<3;a++){const f=(t*.52+a/3)%1;if(k===2&&f>smooth(p*2))continue
 const r=svg.getPointAtLength(f*svg.getTotalLength());line('M'+(r.x+13)+' '+(r.y-7)+'l-13 8 15 6',blue,4)}
 }
 line('M388 476Q610 357 824 403C890 418 871 467 795 462Q650 451 388 476Z',ink,6,light)
 if(k>=4){
 for(let j=0;j<4;j++){
 const x=595+j*68
 arrow(x,326,x,382,orange,k===4?u:1)
 if(k>=5)arrow(x,589,x,491,green,u)
 }
 text('குறைவு',986,327,37,orange,145)
 if(k>=5)text('அதிகம்',986,554,37,green,184)
 }
 g.restore();label(['','','காற்றின் திசை  ←','காற்று கீழே விலகுகிறது','மேலே குறைந்த அழுத்தம்','அழுத்த வேறுபாடு → தூக்கு விசை'][k]);return true
 }
 if(q.type==='bridge'){
 const moves=crossings,n=k-3
 const {side,sum}=bridgeState(n)
 const moving=moves[n]||[],dir=n>=0&&n%2?-1:1
 const step=n<0?0:u,elapsed=sum+(step>=.98?Math.max(0,...moving):0)
 for(let j=0;j<3;j++)for(let i=0;i<9;i++)line('M'+(345+i*80-40*(t%2))+' '+(564+j*25)+'q20 -15 40 0t40 0',blue,3)
 for(const x of [354,928]){rect(x-9,305,18,305,ink,7);rect(x-20,300,40,15,orange,6)}
 line('M354 312Q641 480 928 312',ink,5)
 for(let i=1;i<12;i++){const f=i/12;rect(352+574*f,312+336*f*(1-f),4,184-336*f*(1-f),ink)}
 rect(145,493,987,19,ink,8)
 for(let i=0;i<29;i++)rect(357+i*20,494,16,13,orange,2)
 const token=(id:number,x:number,y:number)=>{
 if(k===0){g.save();g.globalAlpha=smooth(4*p-[1,2,5,10].indexOf(id)*.74);y+=54*(1-g.globalAlpha)}
 if(k===1&&[1,2,5,10][Math.min(3,Math.floor(4*p))]===id)rect(x-42,y-41,84,82,orange,38)
 rect(x-38,y-36,76,72,white,32);rect(x-34,y-32,68,64,id<5?'#175ca7':'#933c20',30);text(String(id),x,y,36,'#fff');if(!k)g.restore()}
 ;[1,2,5,10].forEach((id,i)=>{
 const start=side.has(id)?995:191
 const x=start+i%2*85,y=362+Math.floor(i/2)*87
 if(!moving.includes(id))token(id,x,y)
 else token(id,x+dir*804*step,y+(413-y)*Math.sin(step*Math.PI))
 })
 const fx=dir===1?240+804*step:1044-804*step
 g.save();g.translate(fx,295);if(k===2)g.rotate(-.25*Math.sin(p*6.28));g.scale(dir,1)
 line('M16 -10L85 -15V15L16 10Z','#f6ad2355',2,'#ffbd3855')
 rect(-42,-11,55,22,ink,6);rect(5,-20,20,40,orange,5);g.restore()
 text(n<0?['?','1     2     5     10','≤ 2'][k]:sum+' + '+Math.max(...moving)+' = '+(sum+Math.max(...moving)),641,254,42,ink,470)
 label(n<0?['4 பேர்  •  1 விளக்கு','நேரம் நிமிடங்களில்','ஒரு பயணம்  •  1 அல்லது 2 பேர்'][k]:'மொத்த நேரம்   '+elapsed+' நிமிடம்',k===7?green:blue)
 g.restore();return true
 }
 if(q.type==='web'){
 const dns=k===2||k===3
 const y=463
 const pathD=dns?'M361 450L604 316':'M358 463H936'
 line(pathD,blue,5,'',k===0||k===2?smooth(p*2):1)
 if(dns){rect(533,249,240,105,light,23);text('DNS',653,300,50,ink)}
 g.drawImage(art.get('laptop'),148,352,232,232)
 for(let j=0;j<3;j++){
 const z=366+j*67;rect(930,z,180,58,ink,12)
 rect(952,z+20,72,11,white,5);rect(1066,z+19,18,18,(t*2+j)%3<1?'#ffbd4a':'#61eaa8',9)
 }
 if(!dns)for(const x of [529,774]){
 rect(x-49,y-41,98,82,light,21)
 arrow(x-30,y-14,x+30,y-14,green);arrow(x+30,y+14,x-30,y+14,blue)
 }
 if(k===1){const f=(t*.49)%1;rect(369+f*540,455,16,16,green,7)}
 if(k>=2&&k<7)for(let j=0;j<(k>=5?4:1);j++){
 const a=(p*(k>=5?1.36:1.03)-j*.11)
 if(a<0||a>1)continue
 const f=k===2||k===4?a:1-a
 const x=362+f*(dns?213:566),z=dns?450-122*f:y
 rect(x-23,z-19,46,38,'#bd4817',8);text(k<5?k===3?'←':'→':String(j+1),x,z,26,'#fff')
 }
 if(k===7){
 rect(186,402,156,106,white,5);rect(196,411,136,20,blue,3)
 for(let i=0;i<3;i++)rect(197,444+i*21,124*smooth(3*p-i*.44),9,green,3)
 }
 text('உலாவி',265,603,36,ink,245);text('சேவையகம்',1017,603,36,ink,254)
 if(!dns)text(['வலைத்தளம்','இணைந்த வலைகள்','','','கோரிக்கை →','← பதில்','← தரவுப் பொதிகள்','HTML'][k],638,301,44,blue,590)
 label(['உலாவி  ↔  சேவையகம்','வலைகளுக்கு இடையே வழிகாட்டிகள்','பெயர் → DNS','DNS → இணைய முகவரி','உலாவி → சேவையகம்','தரவு சிறு பகுதிகளாக வருகிறது','ஒவ்வொரு இணைப்பாகப் பயணம்','தரவு → வலைப்பக்கம்'][k])
 g.restore();return true
 }
 g.restore();return false
}
