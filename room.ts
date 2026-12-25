export function dress(g:CanvasRenderingContext2D){
 function rect(x:number,y:number,w:number,h:number,c:string,r=0){
 g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function oval(x:number,y:number,w:number,h:number,c:string,a=0){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
 }
 // Window, evening canopy, carved transoms and curtain folds
 const sky=g.createLinearGradient(0,360,0,935)
 sky.addColorStop(0,'#73acb1');sky.addColorStop(.67,'#ffd49b');sky.addColorStop(1,'#ef9158')
 g.fillStyle=sky;g.fillRect(627,344,594,710)
 oval(1050,680,64,64,'#fff6cf')
 for(let i=0;i<110;i++){
 const x=637+i*31%570,y=765+Math.sin(x*.009)*67+i*2
 oval(x,y,30+i%30,58,i<45?'#83916b':i<75?'#546d58':'#324e48')
 }
 for(const x of [651,934,1200])rect(x,329,24,698,'#824527')
 for(const y of [550,895])rect(646,y,576,20,'#814a32')
 for(const x of [430,1210]){
 for(let i=0;i<10;i++){
 const u=x+i*22
 g.beginPath();g.moveTo(u,249);g.bezierCurveTo(u-15,460,u+45,770,u,1060);g.lineTo(u+31,1060);g.lineTo(u+31,249);g.fillStyle=['#743733','#984538','#b8583d','#d57b4b','#9b4235'][i%5];g.fill()
 }
 rect(x-5,252,239,14,'#5a3326',6)
 }
 for(const x of [54,1510]){
 rect(x,510,350,314,'#9d5c39',8);rect(x+8,518,334,298,'#633726');rect(x+20,530,310,274,'#fff2cc')
 rect(x+42,552,266,230,'#e69764')
 oval(x+192,630,53,53,'#fff2c8')
 for(let i=0;i<3;i++){
 g.beginPath();g.moveTo(x+42,762-i*7);g.lineTo(x+130+i*52,614+i*42);g.lineTo(x+308,738-i*15);g.lineTo(x+308,782);g.lineTo(x+42,782);g.fillStyle=['#97504a','#744555','#354e51'][i];g.fill()
 }
 }
 rect(0,927,1920,172,'#82513c')
 for(let i=0;i<24;i++)rect(i*86,944,78,142,'#93583c',6)
 rect(0,918,1920,16,'#593327');rect(0,912,1920,8,'#f1b07a')
 rect(153,1005,1610,360,'#244945',96)
 for(const x of [173,703,1233]){
 rect(x,1020,514,322,'#48746c',57);rect(x+6,1027,502,305,'#618a76',50)
 for(let n=0;n<5;n++)oval(x+55+n*100,1116,9,8,'#34534a')
 }
 for(const x of [175,1740]){
 for(let j=0;j<19;j++){
 const a=Math.sin(j*1.9)*1.15
 oval(x+Math.sin(a)*99,1060-Math.cos(a)*154-j*3,19,110,j%3?'#364d39':'#668051',a)
 }
 rect(x-77,1040,154,186,'#a25239',43);rect(x-88,1030,176,34,'#d5804c',10)
 }
 for(const x of [220,960,1700]){
 const glow=g.createRadialGradient(x,443,12,x,443,339)
 glow.addColorStop(0,'#ffefa8aa');glow.addColorStop(1,'#ffbd5100')
 g.fillStyle=glow;g.fillRect(x-340,103,680,680)
 }
 const v=g.createRadialGradient(960,720,230,960,780,1080)
 v.addColorStop(0,'#ffd88415');v.addColorStop(1,'#39152070');g.fillStyle=v;g.fillRect(0,0,1920,1600)
}
