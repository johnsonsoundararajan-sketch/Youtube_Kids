import {smooth} from './motion.mjs'
// Front projection, in each actor's chin-relative rig units.
const pivots=[
 [2070,199,245,282],[1970,130,125,119],[2110,199,215,265],
 [2100,198,215,245],[2020,135,145,150],[2010,132,133,124],[2090,195,236,275],[2070,160,188,201]]
export function anatomy(id:number,m:number[],ratio:number){
 const [y,h,k,f]=pivots[id]
 return {hip:y/ratio,hipX:h/ratio,knee:m[19],kneeX:k/ratio,ankle:m[20],footX:f/ratio,covered:[1,4,5].includes(id)}
}
export function gait(time:number,duration:number,travel:number,depth:number,run=false){
 const n=Math.max(2,Math.round(duration/(run?.32:.52)))
 const clock=Math.min(n,Math.max(0,time*n/duration))
 const index=Math.min(n-1,Math.floor(clock)),q=clock-index
 const envelope=smooth(clock/.65)*smooth((n-clock)/.65)
 const dist=(i:number)=>i<=0?0:i>=n-1?1:i/(n-1)
 const root=dist(index)+(dist(index+1)-dist(index))*(q-.095*Math.sin(2*Math.PI*q))
 const feet=[-1,1].map((side,k)=>{
 const contact=index%2===k
 const swing=contact?0:smooth((q-.09)/.84)
 const lock=contact?dist(index):dist(index-1)+(dist(index===n-1?n:index+1)-dist(index-1))*swing
 const arc=Math.sin(swing*Math.PI)
 return {side,contact:contact||!swing||swing===1,x:(lock-root)*travel,y:(lock-root)*depth-arc*(run?19:11),roll:arc*(.13-.25*swing),arc}
 })
 const phase=clock*Math.PI
 return {root,feet,index:Math.floor(clock*4)%8,weight:Math.sin(phase)*envelope,
 twist:Math.cos(phase)*envelope,down:(2.4+2.1*Math.sin(phase*2))*envelope,envelope}
}
// Cosine law in the leg plane. Forward knee excursion projects primarily into depth.
export function legIK(b:any,foot:any,side:number,pelvis:number,shift:number,seat:number){
 const upper=Math.hypot(b.knee-b.hip,b.kneeX-b.hipX)
 const lower=Math.hypot(b.ankle-b.knee,b.footX-b.kneeX)
 const vx=side*(b.footX-b.hipX)+(foot?.x||0)-shift
 const vy=b.ankle-b.hip+(foot?.y||0)-pelvis
 const span=Math.hypot(vx,vy)
 const d=Math.max(Math.sqrt(upper**2+lower**2+2*upper*lower*Math.cos(2.48)),Math.min(span,upper+lower))
 const along=(d*d+upper*upper-lower*lower)/(2*d)
 const depth=Math.sqrt(Math.max(0,upper*upper-along*along))
 const bend=Math.acos(Math.max(-1,Math.min(1,(d*d-upper**2-lower**2)/(2*upper*lower))))
 const forward=depth*(.14+.11*(foot?.arc||0))
 const kneeX=shift+vx*along/span+side*(forward*vy/span+b.hipX-b.kneeX)
 const kneeY=b.hip+pelvis+vy*along/span-side*forward*vx/span
 return {kx:kneeX,ky:(kneeY-b.knee)*(1-seat)+seat*Math.min(6,pelvis*.1),bend,foot}
}
export const handLibrary={relaxed:[0,1],open:[-.16,1],fist:[.56,.54],point:[-.09,.93],grip:[.43,.68],cup:[.54,.67],phone:[.33,.73],rest:[.09,.96]}
export function gesture(text:string,action:string){
 if(/இல்லை|வேண்டாம்|வேணாம்|no way|disagree|not true/i.test(text))return 'Disagree'
 if(/யோசி|நினைக்|think|hmm/i.test(text))return 'Think'
 return action
}
