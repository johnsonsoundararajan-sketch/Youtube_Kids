import {anatomy,legIK,handLibrary} from './skeleton'
import {limbs} from './limbs'
import {movement} from './motion'
// A continuous textured lattice. Bones are evaluated in sheet space before
// rasterizing the two triangles of each cell into a single Pixi texture.
import {Container,Sprite,Texture} from 'pixi.js'
import {eases} from 'animejs'
import {facialRig} from './face'
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function ramp(a:number,b:number,x:number){const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
const bell=(x:number)=>Math.exp(-x*x)
export function rig(id:number,map:number[],im:ImageData,seam:number[][],ratio:number,arms:HTMLCanvasElement[],scale=4){
 const [, ,hx,hy,ax,ay,ex,ey,mx,my,eyes,gap,top,right,h,wx,wy,end,legs,knee,ankle,foot]=map
 const src=im.data,res=4,stride=im.width*4
 const canvas=document.createElement('canvas'),pad=26
 const W=canvas.width=(right+pad*2)*scale,H=canvas.height=(Math.ceil(im.height/res)+pad*2)*scale
 const ctx=canvas.getContext('2d')!,image=ctx.createImageData(W,H),out=image.data
 const root=new Container(),texture=Texture.from(canvas),sprite=new Sprite(texture)
 sprite.scale.set(1/scale);sprite.position.set(-pad,-pad);root.addChild(sprite);root.pivot.set(hx,hy)
 // Fine topology around the original eyes and mouth, coarser body grid.
 const X:number[]=[],Y:number[]=[]
 for(let x=0;x<=right+5;x+=Math.abs(x-mx)<gap*1.7?1:4)X.push(x)
 for(let y=top-2;y<=im.height/res+4;y+=y>eyes-17&&y<hy+6?1:4)Y.push(y)
 const cols=X.length
 const nodes=Y.flatMap(y=>X.map(x=>{
 const j=seam.findIndex(p=>p[0]>=y*ratio)
 const [a,b]=seam[Math.max(0,j-1)], [c,d]=seam[Math.max(j,0)]
 const boundary=((j<0?seam[seam.length-1][1]:j===0?b:b+(d-b)*(y*ratio-a)/(c-a))-450)/ratio
 const outer=hx-Math.abs(x-hx)
 const arm=ramp(boundary+2,boundary-9,outer)*ramp(ay-6,ay+35,y)*ramp(ey+8,ey+3,y)
 
 const head=ramp(hy+15,hy-15,y)*ramp(h*.84,h*.48,Math.abs(x-hx))
 const lip=bell((x-mx)/(gap*.64))*bell((y-my)/(gap*.41))
 const eyeY=eyes
 const eye=bell((Math.abs(x-mx)-gap*.5)/(gap*.37))*bell((y-eyeY)/(gap*.27))
 const brow=bell((x-mx)/gap)*bell((y-eyes+gap*.44)/(gap*.2))
 return {x,y,arm,head,lip,eye,eyeY,brow,X:0,Y:0}
 }))
 type Node=typeof nodes[number]
 // Skip only fully transparent source cells. Geometry is constant across frames.
 const cells:number[]=[]
 for(let j=cols+1;j<nodes.length;j++){
 if(j%cols===0)continue
 const a=nodes[j-cols-1],d=nodes[j]
 let solid=false
 for(let y=Math.max(0,Math.floor(a.y*res)-1);!solid&&y<=Math.min(im.height-1,Math.ceil(d.y*res)+1);y++)
 for(let x=Math.max(0,Math.floor(a.x*res)-1);x<=Math.min(im.width-1,Math.ceil(d.x*res)+1);x++)if(src[y*stride+x*4+3]){solid=true;break}
 if(solid)cells.push(j)
 }
 const bones=anatomy(id,map,ratio)
 const chains=limbs(root,arms,map,ratio)
 const face=facialRig(id)
 let pose=face.pose(null,0)
 function triangle(a:Node,b:Node,c:Node){
 const bx=b.X-a.X,by=b.Y-a.Y,cx=c.X-a.X,cy=c.Y-a.Y
 const det=bx*cy-by*cx
 if(det<.001)return
 const l=Math.max(0,Math.ceil(Math.min(a.X,b.X,c.X))),r=Math.min(W-1,Math.max(a.X,b.X,c.X))
 const first=Math.max(0,Math.ceil(Math.min(a.Y,b.Y,c.Y))),last=Math.min(H-1,Math.max(a.Y,b.Y,c.Y))
 for(let y=first;y<=last;y++)for(let x=l;x<=r;x++){
 const u=((x-a.X)*cy-(y-a.Y)*cx)/det,v=((y-a.Y)*bx-(x-a.X)*by)/det
 if(u<-.00001||v<-.00001||u+v>1.00001)continue
 const sx=a.x+u*(b.x-a.x)+v*(c.x-a.x)
 let sy=a.y+u*(b.y-a.y)+v*(c.y-a.y)
 // Re-map the original upper and lower lip pixels in texture space.
 // The inner surface exists only between their deformed boundaries.
 const q=(sx-mx)/(gap*face.width)
 if(Math.abs(q)<1&&Math.abs(sy-my)<gap*.55){
 const fall=1-q*q
 const center=my+face.slope*(sx-mx)-gap*face.curve*q*q
 const dy=(sy-center)/gap,upper=-pose.open*.31*fall,lower=pose.open*.69*fall
 const half=face.band*fall
 if(dy>upper&&dy<lower&&pose.open*fall*gap*scale>1.35){
 const r=(dy-upper)/(lower-upper),k=(y*W+x)*4
 const enamel=Math.min(.58,pose.teeth*.64)*fall
 const back=1-.25*Math.abs(q)
 const color=r<enamel?[255,241,222]:r>1-pose.tongue*.56*fall?face.tongue:face.inside
 for(let c=0;c<3;c++)out[k+c]=color[c]*back
 out[k+3]=255;continue
 }
 const offset=dy<0?-half-upper:half-lower
 sy+=offset*gap*bell(dy/.24)
 }
 if(sx<0||sx*res>=im.width-1||sy<0||sy*res>=im.height-1)continue
 const p=Math.floor(sy*res)*stride+Math.floor(sx*res)*4,k=(y*W+x)*4
 const dx=sx*res%1,dy=sy*res%1
 let alpha=0
 const shade=1
 if(scale<=2&&sy>hy+9){out[k]=src[p];out[k+1]=src[p+1];out[k+2]=src[p+2];out[k+3]=src[p+3];continue}
 for(let channel=3;channel>=0;channel--){
 const j=p+channel
 let value=(src[j]*(1-dx)+src[j+4]*dx)*(1-dy)+(src[j+stride]*(1-dx)+src[j+stride+4]*dx)*dy
 if(channel===3){alpha=value;out[k+3]=value;if(value<1)break}
 else out[k+channel]=value*shade
 }
 }
 }
 return {root,hx,hy,ax,ay,bones,mouth:my-hy,drop:Math.max(39,(knee-hy-119)*.77),span:( [3758,3816,3666,3758,3742,3776,3736,3363][id]/ratio)-top,bottom:[3758,3816,3666,3758,3742,3776,3736,3363][id]/ratio-hy,height:h,update(t:number,active:boolean,cue:any,beat:number,action:string,gesture:number,reaction:number,expression:string,lead:number,sitting:boolean,targets:any[]=[],look=0,acting?:any){
 const period=3.08+id*.193,cycle=Math.floor((t+id*.77)/period)
 const breath=acting?.fixed?0:Math.sin(t*(1.85+id*.093)+id*2.1),blink=bell(((t+id*.77)%period-period*(.47+.24*Math.sin(cycle*4.42+id)))/.063)
 const lean=acting?.lean||0,roll=acting?.roll||0
  const emphasis=eases.outQuad(gesture)
 const reach=action==='Reveal'?1.22:action==='Shrug'?-.65:1
 const shrug=acting?.fixed?0:active&&action!=='Stand'?emphasis*reach:-.2*reaction

 const motions=[-1,1].map(side=>movement(active?action:'Stand',t,gesture,side,lead,beat))
 if(acting?.fixed&&gesture===0)for(const m of motions){m.arm=m.flex=m.wrist=0}
 if(sitting&&(!active||action!=='Stand up'))for(const m of motions){m.body=40;m.sit=1}
 for(const m of motions)if(m.sit)m.body=m.sit*Math.max(39,(knee-hy-119)*.77)
 if(acting)for(const m of motions){m.sit=acting.seat;m.body=m.sit*Math.max(39,(knee-hy-119)*.77)+(1-m.sit)*(acting.step?m.body:0)}
 const walk=acting?.gait,seat=acting?.seat||0
 const shift=walk?-4*walk.weight:Math.sin(seat*Math.PI)*2
 const legsIK=motions.map((m,i)=>{
 const side=i?1:-1
 if(walk){
 m.body=walk.down+side*walk.twist*.9
 m.arm=.025*walk.envelope+.18*walk.twist*side
 m.flex=.17*walk.envelope+.12*walk.twist*side
 m.wrist=.07*walk.twist*side
 }
 if(active&&side===lead&&['Stand','Nod','Think','Disagree','Surprise','Confusion'].includes(action)){
 m.arm=-.12*gesture
 m.flex=gesture*(action==='Think'||action==='Confusion'?2.22:action==='Disagree'?1.65+.33*Math.sin(beat*9):1.24)
 m.wrist=gesture*.26
 }
 return legIK(bones,walk?.feet[i],side,m.body,shift,seat)
 })
 const joints=chains.map((chain,i)=>{
 const main=(i?1:-1)===lead
 const key=targets[i]?.[3]===2?'cup':targets[i]?.[3]?'phone':!active||gesture<.08?seat?'rest':'relaxed':action==='Point'&&main?'point':action==='Think'?'fist':action==='Cross arms'?'grip':'open'
 return chain(motions[i],targets[i],handLibrary[key],targets[i]?.[3]?1:gesture)
 })
 if(acting)acting.trace={legsIK,shift,bones,body:motions.map(m=>m.body),joints}
 const laugh=action==='Laugh'?gesture*Math.sin(beat*19):0
 const tilt=roll+(expression==='confused'?.08*gesture:expression==='embarrassed'?-.09*gesture:0)+(action==='Confusion'?.11*gesture:0)+.095*shrug-.08*reaction+.014*breath
 const nod=(acting?.nod||0)+laugh*2.6+(action==='Nod'?gesture*4*Math.sin(beat*9):0)+(active?1.8*Math.sin(beat*7)*gesture:3*reaction)*h/65
 const surprise=action==='Surprise'?gesture:expression==='surprise'&&!active?reaction:0
 const smile=acting?.smile??(action==='Laugh'?gesture:expression==='smile'?.8:reaction*.9+Math.max(0,shrug)*.4)
 pose=face.pose(active?cue:surprise>.05?{key:'surprise',mix:{surprise,rest:1-surprise},energy:0}:null,smile)
 const jaw=pose.open*gap*.38
 const browRaise=(action==='Ask'?shrug:reaction)*gap*.115+surprise*gap*.08
 for(const n of nodes){
 const {x,y,arm,head,lip,eye,brow}=n
 let px=x,py=y
 const rotate=(ox:number,oy:number,angle:number)=>{
 const dx=px-ox,dy=py-oy,s=Math.sin(angle),c=Math.cos(angle)
 px=ox+dx*c-dy*s;py=oy+dx*s+dy*c
 }
 const side=Math.sign(x-hx)
 const k=side>0?1:0,m=motions[k],joint=joints[k]
 const weight=arm*ramp(ay,ey-3,y)
 px+=weight*joint.dx
 py+=weight*(joint.dy-1.5*shrug-.55*reaction)
 const leg=m.sit?clamp((y-hy-119)/(knee-hy-119)):ramp(Math.min(legs,hy+146),knee,y)
 const shoe=ramp(ankle-6,foot,y)
 py+=m.body*(1-leg)-m.lift*leg
 px+=leg*(1-shoe)*m.swing*6+side*m.sit*leg*ramp(ankle,knee,y)*8
 if(shoe&&!walk)rotate(hx+side*26,ankle,side*shoe*m.lift*.008)
 if(acting&&!acting.vehicle&&(walk||seat||acting.transition)){
 const legPose=legsIK[k],foot=legPose.foot
 const f=bones.covered?.34:1
 const thigh=clamp((y-bones.hip)/(knee-bones.hip)),shin=clamp((y-knee)/(ankle-knee))
 const waist=ramp(hy,bones.hip,y)
 const kneeBlend=thigh*(1-shin)
 const split=bones.covered?ramp(0,bones.hipX,Math.abs(x-hx)):ramp(0,13,Math.abs(x-hx))
 const fx=(foot?.x||0),fy=(foot?.y||0)
 const blend=bones.covered?f+(1-f)*ramp(ankle-50,ankle,y):1
 px-=leg*(1-shoe)*m.swing*6+side*m.sit*leg*ramp(ankle,knee,y)*8
 py-=m.body*(1-leg)-m.lift*leg
 px+=shift*waist*(1-thigh)+split*legPose.kx*kneeBlend*f+fx*shin*blend*split
 py+=m.body*(1-thigh)+legPose.ky*kneeBlend+fy*shin*blend*split
 if(foot&&shoe)rotate(hx+side*bones.footX+fx,ankle+fy,shoe*foot.roll)
 }
 if(head){
 px+=(x-mx)*lip*(pose.width/face.width-1)
 const chin=ramp(my,my+gap*.52,y)*ramp(hy+9,hy,y)*bell((x-mx)/gap)
 rotate(hx+gap,eyes,-chin*pose.open*.10)
 py+=chin*jaw
 const cheek=bell((Math.abs(x-mx)-gap*.58)/(gap*.34))*bell((y-my+gap*.2)/(gap*.39))
 py-=cheek*pose.lift*gap*.06+lip*Math.abs(x-mx)*.19*pose.lift
 py-=(y-n.eyeY)*eye*(blink*1.12-.16*surprise)
 px+=eye*look*(.94+.38*reaction)+head*look*2.1
 py-=brow*browRaise;if(expression==='angry')py+=brow*gesture*(4-Math.abs(x-mx)*.32)
 rotate(hx,hy+m.body,tilt*head)
 py+=head*nod
 }
 const upper=ramp(hy+2*h,hy,y)
 if(walk)py-=side*walk.twist*1.65*ramp(hy,ay,y)*ramp(ey,ay,y)
 px+=lean*ramp(knee,hy,y)
 py+=side*roll*18*ramp(hy,ay,y)*ramp(ey,ay,y)
 px-=upper*(shrug*3+reaction*2)
 py-=upper*(laugh*1.3+breath*1.05+Math.abs(shrug)*2)
 n.X=(px+pad)*scale;n.Y=(py+pad)*scale
 }
 const u=ramp(hy+2*h,hy,ey)
 joints.forEach((j,i)=>j.anchor((i?2*hx-ex:ex)+j.dx+lean*ramp(knee,hy,ey)-u*(shrug*3+reaction*2),ey+j.dy-1.5*shrug-.55*reaction-u*(laugh*1.3+breath*1.05+Math.abs(shrug)*2)+motions[i].body))
 out.fill(0)
 for(const j of cells){
 const a=nodes[j-cols-1],b=nodes[j-cols],c=nodes[j-1],d=nodes[j]
 triangle(a,b,c);triangle(b,d,c)
 }
 ctx.putImageData(image,0,0);texture.source.update();return joints.map(j=>j.grip())
 }}
}

