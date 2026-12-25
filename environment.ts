type G=CanvasRenderingContext2D
export function art(g:G){
 const box=(x:number,y:number,w:number,h:number,c:any,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 const oval=(x:number,y:number,w:number,h:number,c:string,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,7);g.fill()}
 const line=(x:number,y:number,u:number,v:number,c:string,d:number)=>{g.strokeStyle=c;g.lineWidth=d;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 const poly=(c:string,...v:number[])=>{g.fillStyle=c;g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill()}
 const grad=(a:string,b:string,y:number,h:number)=>{const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
 function label(s:string,x:number,y:number,d:number,c='#fff2d1'){g.textAlign='center';g.font='bold '+d+'px Georgia';g.fillStyle=c;g.fillText(s,x,y,1100)}
 const rose=(x:number,y:number,r:number,c:string)=>{
 for(let i=0;i<6;i++){const a=i*1.047;oval(x+r*.57*Math.cos(a),y+r*.57*Math.sin(a),r*.52,r*.49,c)}
 oval(x,y,r*.59,r*.55,'#91203c60');oval(x-r*.12,y-r*.12,r*.36,r*.32,'#ffdc76')}
 const bunch=(x:number,y:number,s:number,seed=0)=>{
 g.save();g.translate(x,y);g.scale(s,s)
 for(let j=0;j<11;j++){const a=j*.49-2.45;oval(Math.sin(a)*64,-84+Math.cos(a)*29,15,45,j%2?'#25665a':'#538857',a)}
 for(let j=0;j<15;j++)rose(Math.sin(j*2.4)*Math.sqrt(j)*17,-89+Math.cos(j*2.4)*Math.sqrt(j)*14,20,['#f95c79','#ffd370','#ff9886','#e03457','#fff3de'][(seed+Math.floor(j/5))%5])
 poly('#e3ae70',-74,-67,0,-38,73,-67,9,33,-11,33);poly('#ffedba',-74,-67,34,-19,9,33,-12,33);box(-23,-8,46,14,'#ab2049',5)
 g.restore()}
 function tree(x:number,y:number,s:number){
 box(x-13*s,y-240*s,26*s,240*s,'#725139')
 for(let j=0;j<8;j++)oval(x+Math.cos(j*3)*85*s,y-(231+j*19)*s,(117-j*4)*s,91*s,['#31665c','#39775d','#54955c','#77ac63'][j>>1])}
 function world(l:any,t:number){
 const p=l.location,v=l.vehicle,night=l.environment.light==='night',speed=v?1:0
 box(-1500,-1000,5000,2800,grad(night?'#1c345a':'#76c5e1',night?'#966481':'#fff0c6',0,680))
 oval(1200,143,94,94,'#fff3c6')
 for(let i=0;i<8;i++){let x=(i*403+t*8)%3200-570;oval(x,150+i%3*53,163,24,'#ffffff83');oval(x+30,125+i%3*53,85,40,'#ffffff83')}
 const green=['Beach','Park','Village'].includes(p)
 if(!green)for(let j=0;j<19;j++){
 const x=(j*176+3350-speed*t*86%3344)%3344-600,y=207+(j*97)%309
 box(x,y,169,600,['#82aeb8','#bdbbb6','#a0bac1','#dabfaf'][j%4])
 for(let k=0;k<4;k++)for(let m=0;m<6;m++)box(x+17+k*37,y+24+52*m,21,32,night?'#ffd980':'#eff8eb75',3)}
 box(-1000,650,4000,1900,grad('#c7a280','#ffdeb2',670,500))
 if(p==='Beach'){box(-500,475,3100,305,grad('#288ca4','#89e4ce',475,302));for(let j=0;j<5;j++)oval(960,779+Math.sin(t*2+j)*13-j*44,1490,6,'#fffcea96')}
 else{
 box(-800,638,3600,184,green?'#96bd6b':'#586270')
 for(let i=0;i<10;i++){const x=(i*340+3400-speed*t*436%3400)%3400-620
 if(i%2===0)tree(x,663,.89)
 box(x,731,135,10,green?'#789954':'#ffe4ab')}
 box(-500,806,3000,19,'#f2e0bb')
 for(let i=-4;i<11;i++)line(960+i*170,820,960+i*340,1190,'#af735d55',4)
 for(const h of [862,946,1060])line(-500,h,2600,h,'#af735d55',4)}
 if(v)return
 if(p==='Flower shop'){
 box(-400,-360,2800,1200,'#efc697')
 box(-120,0,2160,840,'#184643',18)
 for(let j=0;j<5;j++){box(j*390,120,370,695,grad('#163336','#4e8072',240,600),9);poly('#ffffff12',j*390,290,j*390+129,290,j*390+5,747,j*390,747)}
 for(const h of [502,726]){
 for(let j=0;j<15;j++){const x=8+j*141;bunch(x,h-62,.97,j%5);poly('#b4734a',x-52,h-76,x+52,h-76,x+36,h,x-36,h);box(x-55,h-77,110,16,'#f2b577',4)}
 box(-200,h,2500,22,'#a46949');box(-200,h,2500,7,'#ffd096')}
 box(-200,752,2500,90,'#216256')
 for(let i=-4;i<22;i++){let x=i*106;const c=i%2?'#fbe2b9':'#c64b56';box(x,98,107,114,c);oval(x+53,211,53,35,c)}
 box(-500,-800,3000,920,'#174441');box(-500,109,3000,9,'#eebc6e')
 label('M A L A R   •   F L O W E R S',960,83,64)
 for(let x of [278,1642]){line(x,241,x,342,'#473028',6);oval(x,350,48,47,'#ffcf6077');oval(x,352,28,31,'#fff0aa')}
 return}
 if(['Street','Highway','Beach','Park','Village'].includes(p)){
 if(p==='Highway'){
 box(-600,482,3010,59,'#656579');for(let q of [4,632,1305,1840])box(q,526,95,115,'#666671')
 for(let x=-100;x<2200;x+=143)box(x,631,128,56,'#e7b449',6)
 }
 if(p==='Village'){box(33,431,570,251,'#e4a45f');poly('#a54a35',-38,458,305,215,670,458);box(221,485,108,197,'#563931')}
 if(p==='Street'||p==='Highway'){box(1650,196,15,477,'#354e54');box(1600,236,316,108,'#245969',11);label('CHENNAI  →',1758,307,37)}
 if(p==='Park'){for(let x of [77,1412]){for(let k=0;k<4;k++)box(x,572+k*43,457,33,'#9d573c',8);for(let a of [34,400])box(x+a,723,17,102,'#28414a')}}
 return}
const transit=['Airport','Railway station','Bus stop'].includes(p),school=['Classroom','College'].includes(p),meal=['Kitchen','Restaurant','Tea shop'].includes(p),office=['Office','IT company'].includes(p)
 if(p!=='Bus stop'){
 box(-600,-600,3100,1440,p==='Cinema'?'#672545':school?'#a7c5ac':'#ebc8a5')
 for(let x of [48,1438]){box(x,120,432,492,'#fff2ce',12);box(x+14,138,403,454,grad('#7ebfd8','#fbe9b0',132,440));tree(x+200,591,.6);box(x+208,128,15,476,'#fff2ce')}
 box(-500,810,3000,32,'#795245')}
 box(480,70,960,school?460:116,school?'#21594c':'#354659',14)
 label(p==='Room'?'HOME':p.toUpperCase(),960,149,56)
 if(transit){label(p==='Bus stop'?'21G   •   47A':'DEPARTURES     08:45     09:10',960,299,48,'#284950');for(let x of [29,1857])box(x,67,34,759,'#394957');box(13,46,1896,36,'#294657')}
 if(school)label('a² + b² = c²',960,357,89)
 if(p==='Bedroom'||p==='Room'){box(302,470,1316,328,'#9e6557',49);box(335,519,1250,295,p==='Bedroom'?'#fdf4dd':'#e69c75',34);for(let x of [420,1050])box(x,493,414,159,'#fff4d8',42);box(290,655,1340,161,'#468888',38)}
 else for(let x of [90,737,1384]){
 box(x,640,454,33,'#714f44',12);for(let a of [18,408])box(x+a,670,25,163,'#795148')
 if(office){box(x+181,536,24,107,'#404759');box(x+41,356,326,233,'#202c45',13);box(x+56,371,296,196,'#46889a');for(let i=0;i<6;i++)box(x+76,390+i*26,92+i%3*38,6,'#b1e6e0')}
 if(meal){for(let j=0;j<4;j++){box(x+44+j*86,581,62,61,'#faf0df',12);oval(x+76+j*86,585,29,7,'#a34e2c')}line(x+220,0,x+220,218,'#674440',7);oval(x+220,237,88,44,'#d3723a');oval(x+220,257,62,13,'#ffe79d')}
 if(p==='Mall'||p==='Cinema')for(let j=0;j<3;j++)box(x+j*146,442,133,192,p==='Mall'?['#dd974b','#d95864','#f8deb1'][j]:'#ab2642',29)}
 if(p==='Railway station'){
 box(-400,323,2620,356,'#175786',28)
 box(-400,539,2620,49,'#efd58c')
 for(let x=-100;x<1970;x+=212){box(x,371,181,131,'#c6e5ec',14);box(x+12,382,155,109,'#45637a',12);line(x+89,380,x+89,494,'#c6e5ec',7)}
 for(let x=0;x<2110;x+=483){box(x,339,139,326,'#9b3944',7);box(x+23,381,93,124,'#572338',7)}
 box(-500,661,2920,33,'#28374b');box(-500,703,2920,18,'#fccc38')
 }
 if(p==='Airport'){
 box(-600,211,3100,458,grad('#7bbbd5','#eef1ca',210,411))
 box(-600,596,3100,86,'#8997a1')
 oval(912,488,722,72,'#fff7e9');poly('#bd4150',142,482,114,273,221,273,412,469)
 poly('#e3e6eb',765,492,1281,333,1362,333,1044,503)
 for(let j=0;j<34;j++)oval(373+j*33,467,9,13,'#185076')
 for(let x=35;x<2000;x+=300)box(x,207,21,477,'#41566b')
 }
 if(p==='Bedroom'){box(76,212,373,592,'#9e5744');box(103,245,315,548,'#c77f56');box(250,241,8,552,'#814539');oval(218,503,11,11,'#fae29c');box(466,549,916,240,'#517695',34);box(466,545,916,67,'#fcdfc3',22)}
 if(p==='IT company'){for(let j=0;j<7;j++){box(776,218+j*56,369,49,'#282d43',8);for(let i=0;i<9;i++)box(810+i*31,237+j*56,11,11,i%3?'#50c4ad':'#da8350')}}
 if(p==='College'){box(243,249,1437,426,'#bc7954');poly('#803e3a',115,265,957,147,1800,265);for(let x=285;x<1680;x+=188)box(x,265,68,410,'#ffebc9');box(835,340,231,341,'#573631',19)}
 if(p==='Kitchen'){
 box(421,384,1087,230,'#406867',10)
 for(let x=447;x<1411;x+=215){box(x,405,191,175,'#699283',10);oval(x+160,553,8,8,'#fed391')}
 box(378,647,1164,161,'#ab6540');box(344,615,1232,42,'#f8e0bf',8)
 }
 if(p==='Restaurant'||p==='Tea shop'){for(const x of [378,1020,1669]){box(x,350,125,155,'#264940',5);label(p==='Tea shop'?'CHAI':'MENU',x+62,396,24);for(let j=0;j<4;j++)box(x+12,412+19*j,91,4,'#f5ddaf')}}
 if(l.door){box(112,185,338,645,'#382e3d');box(112,185,338*Math.max(.1,1-(t-l.start)),645,'#965536')}
 }
 function prop(name:string,x:number,y:number){
 g.save();g.translate(x,y)
 if(name==='bouquet'){g.rotate(-.42);bunch(0,0,.83)}
 if(name==='phone'){box(-32,-117,69,135,'#222539',13);box(-25,-110,55,110,'#7997ac',8);oval(-15,-95,7,7,'#21354a')}
 if(name==='laptop'){box(-123,-127,246,140,'#627687',10);oval(0,-67,14,14,'#ebeff0');box(-139,6,278,14,'#28364a',5)}
 if(name==='cup'){box(-41,-66,82,83,'#f5daa7',12);oval(0,-64,41,12,'#7d3722')}
 if(name==='pan'||name==='food'){oval(0,-7,112,30,name==='pan'?'#1d3040':'#fff2d5');oval(0,-17,77,20,'#eca836')}
 if(name==='bag'){box(-80,0,160,172,'#d19146',12);box(-22,-12,44,32,'#704239',10)}
 g.restore()}
 function cabin(x:number,y:number,s:number,back:boolean,t:number){
 g.save();g.translate(x,y);g.scale(s,s)
 if(back){box(-89,-6,178,309,'#202938',33);box(-81,0,162,308,'#995044',29);box(-56,-60,112,101,'#57323a',20);box(-49,-54,98,90,'#975746',18)}
 else{g.rotate(.038*Math.sin(t*2));for(let a of [-.25,3.39,1.57])line(0,0,48*Math.cos(a),48*Math.sin(a),'#2e333f',12)
 g.lineWidth=10;g.strokeStyle='#1c212d';g.beginPath();g.arc(0,0,49,0,7);g.stroke();oval(0,0,20,16,'#465366');oval(0,0,8,6,'#bac5cc')}
 g.restore()}
 function bike(x:number,y:number,s:number,t:number){
 g.save();g.translate(x,y);g.scale(s,s)
 for(let a of [-1,1]){line(0,40,60*a,6,'#3c4451',10);line(50*a,8,76*a,-37,'#212c37',3);oval(78*a,-38,17,10,'#1c2734');oval(78*a,-39,14,7,'#9bcedd');box(49*a-13,0,26,10,'#171f32',4);box(39*a-13,118,27,6,'#252438')}
 box(-17,79,34,112,'#181f2b',14);for(let j=0;j<8;j++)box(-14,90+(j*12+t*185)%94,28,3,'#4a5161')
 for(let a of [-1,1])line(21*a,41,17*a,150,'#b1b8c1',7)
 oval(0,68,44,52,'#ae252f');oval(0,44,31,31,'#242630');oval(0,44,24,24,'#fff3c9');oval(0,105,26,19,'#eb5340');g.restore()}
 return {world,box,oval,line,poly,prop,cabin,bike,bunch,grad}
}