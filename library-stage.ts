export function layers(g:CanvasRenderingContext2D,images:Map<string,HTMLImageElement>,stamp:any){
 const img=(key:string)=>{const a=images.get(key);if(!a)throw Error('Unavailable artwork '+key);return a}
 function sprite(id:string,x:number,y:number,w:number,h:number){
 g.drawImage(img(id),x,y,w,h)
 }
 function shade(x:number,y:number,w:number){
 g.save();g.translate(x,y);g.scale(1,.10)
 const gradient=g.createRadialGradient(0,0,0,0,0,w*.53)
 gradient.addColorStop(0,'#1d102384');gradient.addColorStop(1,'#22132200')
 g.fillStyle=gradient;g.fillRect(-w,-w,w*2,w*2);g.restore()
 }
 function sky(t:number){
 const wash=g.createLinearGradient(0,0,0,820)
 wash.addColorStop(0,'#54b6d5');wash.addColorStop(.69,'#f8e1b0');wash.addColorStop(1,'#819d70')
 g.fillStyle=wash;g.fillRect(-100,-300,2120,1650)
 for(let i=0;i<4;i++){g.globalAlpha=.45;stamp('cloud',(i*620+t*11)%2400-180,206+(i%2)*55,300)}
 g.globalAlpha=1
 }
 function spinning(id:string,x:number,y:number,w:number,cx:number,cy:number,r:number,angle:number){
 g.save();g.translate(x+w*cx,y+w*cy);g.rotate(angle)
 g.beginPath();g.arc(0,0,r*w,0,Math.PI*2);g.clip()
 g.drawImage(img(id),-cx*w,-cy*w,w,w);g.restore()
 }
 function fan(t:number,x:number,y:number,w:number){
 sprite('fan',x,y,w,w)
 spinning('fan',x,y,w,.5,.348,.34,t*8)
 }
 function street(l:any,t:number){
 sky(t)
 const road=img('road')
 g.save();g.globalAlpha=.74;g.drawImage(road,0,55,1920,1130);g.restore()
 for(const [x,w] of [[245,522],[1645,580],[595,388],[1335,350]]){
 g.save();g.globalAlpha=.85;stamp('tower',x,642,w);g.restore()
 }
 if(l.location==='Street'){
 sprite('store',0,312,465,346);sprite('grocery',1450,312,470,346)
 }
 for(const x of [525,1405])stamp('lamp',x,650,310)
 const w=210+119*(1-Math.exp(-t*.58))
 const x=1010+w*.12,y=533+w*.45
 shade(x,y,w);stamp('carFront',x,y+w*.13,w)
 // Sample the imported roadway and lane marking across the intersection.
 const sw=road.naturalWidth
 g.drawImage(road,.43*sw,.77*sw,.03*sw,.14*sw,0,735,1920,390)
 g.save();g.globalAlpha=.4
 for(let i=0;i<8;i++)g.drawImage(road,.49*sw,.77*sw,.02*sw,.06*sw,i*260,877,135,8)
 g.restore()
 for(const x of [110,1810])stamp('signal',x,827,395)
 const width=435,bx=((t*310+440)%2450)-220,by=1003-width*.802
 shade(bx,1005,width)
 sprite('bike',bx-width/2,by,width,width)
 for(const axle of [.146,.854])spinning('bike',bx-width/2,by,width,axle,.655,.134,t*310/(width*.146))
 }
 function interior(l:any,t:number,p:number){
 const flower=l.asset==='florist',office=['Office','IT company'].includes(l.location)
 if(l.asset==='road'){street(l,t);return}
 if(l.asset==='park'){
 sky(t);stamp('tower',1410,746,570);sprite('park',-22,29,1275,900)
 for(const x of [1340,1630,1840])stamp('plant',x,955,250)
 return
 }
 sprite(l.asset,0,0,1920,1080)
 if(images.has('panel')&&l.assets.includes('panel')){
 const open=l.door?Math.sin(Math.PI*p):0
 g.save();g.translate(1520,0);g.scale(1-.68*open,1)
 sprite('panel',-88,238,486,flower?342:670);g.restore()
 }
 if(flower){
 for(let i=0;i<12;i++){
 const x=90+i*118
 g.save();g.translate(x,559);g.rotate(.025*Math.sin(t*1.5+i));g.filter='hue-rotate('+(i%5*37)+'deg)'
 stamp(i%2?'bouquet':'bunch',0,0,220+i%3*35);g.restore()
 }
 for(const x of [135,430,735,1040,1350])stamp('basket',x,584,221)
 for(const x of [110,1810]){shade(x,1042,280);stamp('plant',x,1040,322);stamp('flowers',x,1033,245)}
 stamp('market',1435,220,120)
 for(const x of [295,1615])stamp('roses',x,1030,254)
 }else if(l.location==='Supermarket'){
 for(const x of [345,960,1575]){
 stamp('grocery',x,535,582);stamp('tableTop',x,920,606)
 stamp('basket',x,602,206);stamp('jar',x-201,597,112);stamp('biscuit',x+139,588,93);stamp('fruit',x+199,615,129)
 }
 }else{
 for(const x of [179,1430])stamp('plant',x,936,367)
 if(office){stamp('tableTop',550,804,864);stamp('computer',480,368,310)}
 if(l.location==='Kitchen'){
 stamp('tableTop',530,853,860);stamp('kettle',342,404,225);stamp('jar',165,398,121);stamp('fruit',559,420,137)
 }
 if(l.assets.includes('fan'))fan(t,1160,110,225)
 }
 }
 function foreground(l:any,people:any[]){
 if(l.asset!=='studio'||l.location==='Supermarket')return
 for(const q of people)stamp('tableTop',q.x,1014,485)
 const x=people[0].x
 if(l.location==='Office'||l.location==='IT company')stamp('laptop',x-112,778,223)
 if(l.decor?.includes('peeler'))stamp('peeler',x+20,743,103)
 if(l.decor?.includes('strainer'))stamp('strainer',x-90,805,240)
 if(l.decor?.includes('phone')&&l.props[0]!=='phone')stamp('phone',x+111,759,91)
 }
 return {interior,foreground,fan,shade}
}
