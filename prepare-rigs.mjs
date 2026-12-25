import fs from 'node:fs'
import {PNG} from 'pngjs'
const rows=[
['John',130,770,505,160,653,895,956,835,1510,780,2020,2340,2210,[[930,873],[1240,956],[1550,966],[2340,900]]],
['Senior',14,670,408,194,563,941,840,888,1340,720,1920,2300,3430,[[825,907],[1080,989],[1260,986],[1450,997],[1920,841],[2300,770]]],
['Ram',210,918,605,172,763,906,1070,841,1650,770,2050,2350,2320,[[1020,877],[1260,952],[1480,963],[2050,870],[2350,867]]],
['SIva',160,785,518,146,659,895,1000,810,1500,751,2030,2380,2260,[[1000,833],[1220,930],[1440,963],[1760,904],[2050,790],[2380,834]]],
['Priyanka',180,830,584,191,728,941,1030,842,1510,697,1940,2270,2840,[[1010,880],[1190,949],[1410,990],[1480,947],[1940,785],[2270,744]]],
['Meera',217,770,540,150,676,968,1000,845,1510,680,1930,2280,3550,[[905,1015],[1120,1020],[1360,980],[1500,946],[1930,799],[2280,754]]],
['Aari',180,840,550,157,700,920,1000,825,1540,787,2050,2350,2230,[[960,877],[1260,956],[1520,961],[2050,906],[2350,899]]],
['J',240,879,603,162,753,950,1089,845,1500,680,1854,2175,2148,[[990,935],[1250,985],[1420,1000],[1540,965],[1790,895],[2175,820]]]]
for(const [id,row] of rows.entries()){
 if(process.argv[2]&&process.argv[2]!==String(id))continue
 const [name,top,chin,eyes,gap,my,ax,ay,ex,ey,wx,wy,end,legs,seam]=row
 const dir='public/rigs/'+id+'/'
 fs.mkdirSync(dir,{recursive:true})
 const master=name+'_Char.png'
 if(id===7){
 const file=dir+'turnaround.png'
 if(!fs.existsSync(file))fs.copyFileSync(process.env.USERPROFILE+'/Downloads/image-upscaled-2K.png',file)
 const sheet=PNG.sync.read(fs.readFileSync(file))
 if(sheet.width!==2048||sheet.height!==1152)throw Error('Unexpected J turnaround dimensions')
 // Align the front sprite with the rig origin, preserving the original aspect ratio.
 const pose=new PNG({width:2560,height:3840});pose.data.fill(0)
 for(let y=0;y<1152;y++)for(let x=20;x<565;x++){
 const i=(y*2048+x)*4
 if(!sheet.data[i+3])continue
 for(let j=0;j<3;j++)for(let k=0;k<3;k++)pose.data.writeUInt32LE(sheet.data.readUInt32LE(i),4*((y*3+24+j)*2560+1280+(x-292)*3+k))
 }
 fs.writeFileSync(dir+master,PNG.sync.write(pose))
 }
 if(!fs.existsSync(dir+master))fs.copyFileSync(process.env.USERPROFILE+'/Downloads/'+master,dir+master)
 const {data,width:w,height:h}=PNG.sync.read(fs.readFileSync(dir+master))
 const [knee,ankle,foot]=[[2720,3310,3460],[2850,3540,3650],[2780,3210,3310],[2770,3330,3480],[2870,3300,3400],[2820,3550,3600],[2740,3310,3440],[2580,3054,3132]][id]
 const layers={},labels=new Uint8Array(w*h),parts=[]
 for(let y=0;y<h;y++){
 const j=seam.findIndex(p=>p[0]>=y),[a,b]=seam[Math.max(0,j-1)], [c,d]=seam[Math.max(j,0)]
 const edge=j<0?seam.at(-1)[1]:j===0?b:b+(d-b)*(y-a)/(c-a)
 // Choose a transparent seam between each arm and the torso, when visible.
 const split=[1,-1].map(sign=>{
 if(y<ey||y>end)return edge
 if(id===3&&y>=2040){
 if(sign===-1)return 850
 return y<2210?790+(y-2040)*.2:852
 }
 if(y>2100)return [884,764,860,852,726,733,901,820][id]
 let best=edge,score=Infinity,start=0
 for(let u=540;u<1100;u++){
 const opaque=data[(y*w+(sign===1?u:2559-u))*4+3]>10
 if(!opaque&&!start)start=u
 if(opaque&&start){
 const mid=(start+u)/2
 if(start>540&&u-start>4&&Math.abs(mid-edge)<score&&Math.abs(mid-edge)<80){best=mid;score=Math.abs(mid-edge)}
 start=0
 }
 }
 return best
 })
 for(let x=450;x<2100;x++){
 const i=y*w+x
 if(!data[i*4+3])continue
 const left=x<1280,s=left?'L':'R',dx=Math.abs(x-1280)
 let key='torso'
 if(y>=seam[0][0]-12&&y<end+6&&1280-dx<split[left?0:1]&&!(id===5&&!left&&y<1270))key=(y<ay+120?'shoulder':y<ey?'upperArm':y<wy-56?'forearm':y<wy+34?'wrist':y<wy+158?'hand':'fingers')+s
 else if(y>=legs)key=(y<knee?'thigh':y<ankle?'shin':y<foot?'ankle':'foot')+s
 else if(Math.abs(dx-gap/2)<gap*.41&&Math.abs(y-eyes)<(gap>180?46:24))key='eye'+s
 else if(Math.abs(dx-gap/2)<gap*.48&&y>eyes-gap*.63&&y<eyes-22)key='brow'+s
 else if(Math.abs(y-my)<40&&dx<90)key='mouth'
 else if(y<chin-Math.min(80,65*(dx/130)**2))key=y>my-14&&dx<176?'jaw':'head'
 else if(dx<115&&y<chin+90)key='neck'
 if(!layers[key])parts.push(layers[key]={key,x,y,r:x,b:y,n:parts.length+1})
 const l=layers[key];l.x=Math.min(l.x,x);l.r=Math.max(l.r,x);l.b=y;labels[i]=l.n
 }}
 let count=0
 for(const {key,x,y,r,b,n} of parts){
 const p=new PNG({width:r-x+1,height:b-y+1})
 p.data.fill(0)
 for(let v=y;v<=b;v++)for(let u=x;u<=r;u++){
 const i=v*w+u
 if(labels[i]===n){p.data.writeUInt32LE(data.readUInt32LE(i*4),4*((v-y)*p.width+u-x));count++}
 }
 fs.writeFileSync(dir+key+'.png',PNG.sync.write(p,{deflateLevel:4}))
 }
 if(parts.length<24)throw Error(name+JSON.stringify(parts))
 fs.writeFileSync(dir+'rig.json',JSON.stringify({master,parts,top,chin,eyes,gap,my,ax,ay,ex,ey,wx,wy,end,legs,seam,knee,ankle,foot},null,2))
 if(id===7){
 const {createHash}=await import('node:crypto')
 const locks=JSON.parse(fs.readFileSync('identity.json'))
 locks[id]=Object.fromEntries([master,'rig.json','turnaround.png',...parts.map(p=>p.key+'.png')].map(f=>[f,createHash('sha256').update(fs.readFileSync(dir+f)).digest('hex')]))
 fs.writeFileSync('identity.json',JSON.stringify(locks,null,2))
 }
 console.log(name,count)
}
