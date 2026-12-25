// Prepaint the room once. All textures are deterministic at any seek time.
export function studio(c:CanvasRenderingContext2D,X:number,Y:number,w:number,h:number,paper:string,theme:string,art:Map<string,HTMLImageElement>){
 const {width:W,height:H}=c.canvas,v=H>W
 const dark=theme==='Black'||theme==='Blueprint',green=theme==='Green'
 const palette=dark?['#3f536d','#152134','#633d37','#d79765']:green?['#b3cdbc','#4c7771','#824630','#edbf73']:['#f7e6c4','#abbcb3','#854832','#f0b674']
 function grad(y:number,h:number,...colors:string[]){const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g}
 function panel(x:number,y:number,w:number,h:number,col:string|CanvasGradient,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function stroke(a:number,b:number,x:number,y:number,color:string,width=1){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function shadow(n:number){c.shadowColor=n?'#24132177':'transparent';c.shadowBlur=n;c.shadowOffsetY=n*.58}
 const floor=H-(v?263:152)
 panel(0,0,W,H,grad(0,H,palette[0],palette[1]))
 for(let j=0;j<W;j+=85)panel(j,0,2,floor,'#59383710')
 panel(0,0,W,25,grad(0,25,palette[2],palette[3],palette[2]))
 panel(0,floor-45,W,47,grad(floor-45,47,'#f5d495','#8e5032','#462a26'))
 panel(0,floor,W,H-floor,grad(floor,H-floor,'#7c4635','#d58f57','#f5bc79'))
 for(let k=0;k<7;k++){
 const y=floor+k*22+k*k*5
 stroke(0,y,W,y,'#643829',2);stroke(0,y+3,W,y+3,'#ffddaaa1',2)
 for(let x=-210;x<W;x+=316)stroke(x+k%2*145,y,x+k%2*145+(x-W/2)*.04,y+27+k*10,'#76452d',2)
 for(let j=0;j<78;j++){const x=j*233%W,t=y+6+(j*13)%(16+k*9);stroke(x,t,x+26+j%9*14,t+.5,'#64372027',1.6)}
 }
 const windowW=v?537:332,wy=v?65:71,wh=v?floor-320:537
 shadow(16);panel(-30,wy-20,windowW+50,wh+46,'#854b34',5);shadow(0)
 panel(0,wy-10,windowW+10,wh+24,'#f7daab')
 panel(0,wy,windowW,wh,grad(wy,wh,dark?'#414980':'#7dcced',dark?'#e6a28b':'#f5f5da'))
 c.save();c.beginPath();c.rect(0,wy,windowW,wh);c.clip()
 for(let j=0;j<4;j++){c.globalAlpha=.68;c.drawImage(art.get('cloud')!,j*179-55,wy+47+j%2*73,167,116)}
 c.globalAlpha=1
 for(let k=0;k<3;k++)for(let j=0;j<15;j++){
 const x=j*44,y=wy+wh*(.68+k*.12)+Math.sin(j*.78+k)*34
 c.beginPath();c.arc(x,y,62,0,7);c.fillStyle=['#86b783','#5d977c','#397864'][k];c.fill();panel(x-20,y,62,wh,c.fillStyle)
 }
 for(let j=0;j<3;j++)stroke(j*139,wy,j*139-160,wy+wh,'#ffffff27',47)
 c.restore()
 for(let j=1;j<=2;j++){panel(0,wy+j*wh/3,windowW,12,'#fff3d4');panel(0,wy+j*wh/3+12,windowW,4,'#af7951')}
 panel(windowW/2,wy,17,wh,'#fff1d0');panel(windowW/2+17,wy,4,wh,'#ae724a')
 shadow(9);panel(-10,wy+wh+12,windowW+54,21,palette[3],5);shadow(0)
 function library(x:number,y:number,width:number,height:number){
 shadow(13);panel(x,y,width,height,'#633626',6);shadow(0)
 const n=Math.max(2,Math.floor(height/155)),dy=height/n
 for(let j=0;j<n;j++){
 const base=y+(j+1)*dy-10
 panel(x+10,base-dy+18,width-20,dy-14,grad(base-dy,dy,'#341f24','#965438'))
 for(let k=0;k<Math.floor((width-24)/31);k++){
 const xx=x+14+k*31,hh=dy*(.46+.29*((k*17+j*11)%13)/13)
 if(j===1&&k<4){if(!k)c.drawImage(art.get('shelves')!,xx,base-115,121,117);continue}
 c.save();c.translate(xx,base);if(k%7===4)c.rotate(-.11)
 panel(0,-hh,29,hh,['#315366','#ba5744','#52877a','#d59948','#764350','#f4d399'][((k*7+j*5)%11)%6],3)
 panel(2,-hh+10,25,4,'#ffe4acac');panel(2,-15,25,3,'#ffe4acbb');panel(3,-hh+3,3,hh-5,'#fff9');c.restore()
 }
 panel(x,base,width,15,grad(base,15,palette[3],palette[2]));panel(x,base+14,width,5,'#38212366')
 }
 panel(x-7,y-10,width+14,19,palette[3],3)
 }
 library(v?584:380,v?120:84,v?517:349,floor-(v?120:84))
 library(-8,wy+wh+63,windowW+32,floor-wy-wh-63)
 c.drawImage(art.get('plant')!,v?70:4,wy+wh-96,159,159)
 const glow=c.createRadialGradient(42,wy+90,5,42,wy+90,610)
 glow.addColorStop(0,'#fff5cc73');glow.addColorStop(1,'#fff6cb00');panel(0,0,W,H,glow)
 shadow(32);panel(X-29,Y-29,w+58,h+58,'#432c26',19);shadow(0)
 panel(X-25,Y-25,w+50,h+50,grad(Y,h,palette[3],palette[2],palette[3]),14)
 panel(X-12,Y-12,w+24,h+24,'#473530',7)
 panel(X-8,Y-8,w+16,h+16,grad(Y,h,'#fffefa','#c1cace','#738a90'),5)
 panel(X,Y,w,h,paper)
 for(const x of [X-17,X+w+17])for(const y of [Y-17,Y+h+17]){
 panel(x-7,y-7,14,14,'#644636',7);panel(x-5,y-6,10,10,'#d6d8c5',5);stroke(x-3,y+1,x+3,y-3,'#50575c',2)
 }
}
