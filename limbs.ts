import {Container,Sprite,Texture} from 'pixi.js'
import {solveIK,movement} from './motion'
type Motion=ReturnType<typeof movement>
export function limbs(root:Container,images:HTMLCanvasElement[],map:number[],ratio:number){
 const [,,hx,,ax,ay,ex,ey,, ,,,, , ,wx,wy]=map
 return images.map((image,index)=>{
 const side=index?1:-1
 const mirror=(v:number)=>hx+side*(hx-v)
 const x=mirror(ex),w=mirror(wx),a=mirror(ax)
 const fore=new Container()
 root.addChild(fore)
 const joint=(cx:number,cy:number,bottom:number,r:number)=>{
 const tex=document.createElement('canvas')
 const b=Math.round(cy*ratio),h=Math.round(bottom*ratio)-b
 const radius=Math.round(r*ratio)
 tex.width=880;tex.height=h+radius
 const g=tex.getContext('2d')!
 const start=Math.round(cx*ratio)-440
 g.drawImage(image,start,b,880,h,0,radius,880,h)
 // Reflect a few rows inside the socket so bending never exposes a square cut.
 g.save();g.beginPath();g.arc(440,radius,radius,0,2*Math.PI);g.clip()
 g.translate(0,radius);g.scale(1,-1)
 g.drawImage(image,start,b,880,Math.ceil(radius*.42),0,0,880,radius);g.restore()
 const sprite=new Sprite(Texture.from(tex))
 sprite.pivot.set(440,radius);sprite.scale.set(1/ratio)
 return sprite
 }
 const width=(v:number)=>{
 const row=image.getContext('2d')!.getImageData(0,Math.round(v*ratio),1660,1).data
 let count=0;for(let i=3;i<row.length;i+=4)if(row[i]>100)count++
 return count/(2*ratio)
 }
 const palmY=wy+3,knuckle=wy+15
 const lower=joint(x,ey,palmY,width(ey))
 const hand=joint(w,palmY,knuckle,width(palmY))
 const fx=w+side*1.8
 const digits=joint(fx,knuckle,map[17]+3,width(knuckle)*.87)
 // Retain the original texture. Fold only the distal part of the unused fingers.
 const source=digits.texture.source.resource as HTMLCanvasElement
 let curled:HTMLCanvasElement|undefined,original=digits.texture
 let cuts:number[]=[],row=0
 function fingerCuts(y:number){
 const ctx=source.getContext('2d')!,w=source.width
 const data=ctx.getImageData(0,0,w,source.height).data
 for(let r=Math.floor(y+(source.height-y)*.62);r>y;r--){
 const runs:number[][]=[]
 let left=-1
 for(let x=0;x<w;x++){
 const on=data[4*(r*w+x)+3]>118
 if(on&&left<0)left=x
 if(!on&&left>=0){if(x-left>ratio*.6)runs.push([left,x]);left=-1}
 }
 if(runs.length===4)row=r
 if(runs.length===4)return [0,(runs[3][0]+runs[2][1])/2,(runs[2][0]+runs[1][1])/2]
 }
 return [0,440+8*ratio,440+5*ratio]
 }
 function articulate(count:number,amount:number){
 if(!count||count===4||amount<.02){digits.texture=original;return}
 if(!curled){curled=document.createElement('canvas');curled.width=source.width;curled.height=source.height}
 const ctx=curled.getContext('2d')!,h=source.height,y=digits.pivot.y
 ctx.clearRect(0,0,880,h);ctx.drawImage(source,0,0,880,y,0,0,880,y)
 if(!cuts.length)cuts=fingerCuts(y)
 const slope=row?(count===1?.385:.208):0
 const at=(z:number)=>cuts[count]+(z-row)*slope
 for(const extended of [false,true]){
 ctx.save()
 if(!extended){ctx.translate(0,y);ctx.scale(1,1-.71*amount);ctx.translate(0,-y)}
 const edge=extended?880:0
 ctx.beginPath();ctx.moveTo(edge,y);ctx.lineTo(at(y),y);ctx.lineTo(at(h),h);ctx.lineTo(edge,h);ctx.closePath();ctx.clip()
 ctx.drawImage(source,0,0);ctx.restore()
 }
 if(digits.texture===original)digits.texture=Texture.from(curled)
 digits.texture.source.update()
 }
 const palm=new Container(),tips=new Container()
 fore.addChild(lower,palm);palm.addChild(hand,tips);tips.addChild(digits)
 palm.position.set(w-x,palmY-ey);tips.position.set(fx-w,knuckle-palmY)
 const lenA=Math.hypot(x-a,ey-ay),lenB=Math.hypot(w-x,palmY-ey)
 const baseA=Math.atan2(a-x,ey-ay),baseB=Math.atan2(x-w,palmY-ey)
 return (m:Motion,target:number[]|undefined,pose:number[],blend:number)=>{
 const alpha=baseA+side*m.arm,beta=baseB+side*(m.arm+m.flex)
 const bx=-lenA*Math.sin(alpha),by=lenA*Math.cos(alpha)
 const targetX=bx-lenB*Math.sin(beta),targetY=by+lenB*Math.cos(beta)
 // Cabin view foreshortens the forearm as it extends towards the camera.
 const reach=target?Math.min(lenB,Math.max(30,target[1]-ay-lenA+14)):lenB
 const depth=target?.[2]?Math.min(1,Math.max(0,(target[1]-ay-lenA+34)/48)):0
 let projected=lenB+(reach-lenB)*depth*depth*(3-2*depth)
 fore.scale.set(1,projected/lenB)
 const folded=target?.[4]||0
 const upper=lenA*(1-.34*folded)
 const ik=target?solveIK(target[0]-a,target[1]-ay,upper,projected,side):solveIK(targetX,targetY,lenA,lenB,Math.sign(beta-alpha)||1)
 let dx=a-upper*Math.sin(ik.shoulder)-x,dy=ay+upper*Math.cos(ik.shoulder)-ey
 // A frontal reach swings in depth. Guide the elbow down beside the ribs
 // and shorten the projected forearm instead of flaring the elbow sideways.
 let angle=ik.shoulder+ik.bend
 if(target?.[5]){
 const mix=target[5]
 const tx=hx+side*(66-21*folded),ty=map[3]+78-33*folded
 dx+=(tx-x-dx)*mix;dy+=(ty-ey-dy)*mix
 let vx=target[0]-x-dx,vy=target[1]-ey-dy
 // Shorter forearms require the elbow to follow the wrist earlier.
 const limit=Math.min(1,lenB/Math.max(.001,Math.hypot(vx,vy)))
 dx+=vx*(1-limit);dy+=vy*(1-limit)
 vx*=limit;vy*=limit
 projected=Math.hypot(vx,vy)
 angle=Math.atan2(-vx,vy)
 fore.scale.set(1,projected/lenB)
 }
 if(target?.[6]!==undefined){
 const blend=target[6]
 dx*=blend;dy*=blend
 angle=baseB+Math.atan2(Math.sin(angle-baseB),Math.cos(angle-baseB))*blend
 projected=lenB+(projected-lenB)*blend
 fore.scale.set(1,projected/lenB)
 }
 fore.rotation=angle-baseB
 if(target?.[8]!==undefined){m.wrist=target[8]*target[6];articulate(target[7],target[6])}
 palm.rotation=side*(m.wrist+pose[0]*blend)
 tips.rotation=side*m.wrist*.24
 tips.scale.y=1+(pose[1]-1)*blend
 tips.visible=!target?.[3];hand.visible=target?.[3]!==2
 return {dx,dy,elbow:()=>({x:fore.x-hx,y:fore.y-map[3]}),digits:digits.texture.source.resource,grip:()=>({x:fore.x-projected*Math.sin(angle)-hx,y:fore.y+projected*Math.cos(angle)-map[3]}),anchor:(px:number,py:number)=>fore.position.set(px,py)}
 }
 })
}
