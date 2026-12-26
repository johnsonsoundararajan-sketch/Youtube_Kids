import {gait,gesture} from './skeleton'
import {shop} from './shop'
import {art} from './environment'
import {smooth,speakingActor} from './motion.mjs'
export function cinema(app:any,cast:any[],job:any,W:number,H:number,assets:Map<string,HTMLImageElement>){
 const output=document.createElement('canvas');output.width=W;output.height=H
 const g=output.getContext('2d',{willReadFrequently:true})!,a=art(g),N=cast.length,portrait=job.vertical
 const {box,line,oval,poly}=a
 // Composite the existing Pixi rig on the same canvas as the set, avoiding a GPU readback per layer.
 function draw(node:any){
 if(!node.visible||!node.renderable)return
 g.save()
 node.updateLocalTransform()
 const m=node.localTransform
 g.transform(m.a,m.b,m.c,m.d,m.tx,m.ty)
 if(node.texture)g.drawImage(node.texture.source.resource,0,0)
 for(const child of node.children||[])draw(child)
 g.restore()
 }
 const debug=new URLSearchParams(location.search).has('capture') && location.search.includes('bones')
 const telemetry:any[]=[]
 const props=shop(g,assets)
 const stage=app.stage
 const ids=job.cast
 function setTime(t:number){
 telemetry.length=0
 const frame=Math.round(t*30),l=job.lines.findLast((q:any)=>Math.round(q.start*30)<=frame),beat=t-l.start,p=beat/l.duration,u=smooth(p)
 const cue=job.timeline[frame],speakerActor=speakingActor(l.actor,cue,ids),v=l.vehicle,bike=v==='Bike',car=v==='Car',speaker=ids.indexOf(speakerActor),driver=0
 const walk=l.walk||l.action==='Walk'||l.action==='Run',close=['Close','Punchline','Medium','Reaction'].includes(l.cameraMovement),impact=l.cameraMovement==='Punchline'
 const spacing=portrait&&!v?Math.min(313,930/N):Math.min(501,1710/N),approach=walk?smooth(p/.86):1
 const base=portrait?1.55:1
 const index=job.lines.indexOf(l),prev=job.lines[index-1],act=l.acting
 const shot=act?.shot,listener=ids.indexOf(act?.listener)
 const punch=shot==='Punchline'&&beat>Math.max(.4,l.duration-.94)&&listener!==speaker
 const people=cast.map((person:any,i:number)=>{
 let x=960+(i-(N-1)/2)*spacing,y=1006,s=Math.min(844,spacing*2.1)/person.span
 let rear=false
 const moving=walk&&(l.walk||i===speaker)
 const duration=Math.max(.45,l.duration*.89)
 const stride=Math.max(2,Math.round(duration/.52))*(person.bones.covered?13:22)
 const travel=job.studyWalk?stride:Math.min(stride,42)
 const chairX=x,chairY=y-person.bottom*s,arrive=moving&&job.lines[index+1]?.action==='Sit'
 const path=moving?gait(beat,duration,travel,job.studyWalk?0:35,l.action==='Run'):null
 if(path){x+=s*travel*(path.root-(job.studyWalk?.5:1));y+=s*(job.studyWalk?0:35)*(path.root-1)}
 y-=person.bottom*s
 if(v){
 rear=car&&N>2&&i!==0&&i!==N-1
 s=car?rear?2.98:3.24:Math.min(2.6,1670/(N*202))
 if(car){x=N===1?960:i===0?424:i===N-1?1496:960+(i-(N-1)/2)*343}
 y=(rear?436:476)+Math.sin(t*4.8)*2.5
 if(bike){
 x=960+(i?104:0);y=(i?245:355)+Math.sin(t*7)*2.8
 s=((i?803:870)-y)/person.bottom;rear=i>0
 }
 }
 const id=ids[i],down=act?.entering.includes(id),up=act?.leaving.includes(id)
 const phase=smooth((beat/Math.min(1.65,l.duration)-.055-(id*7%5)*.055)/.68)
 const seat=down?phase:up?1-phase:l.seated?.includes(id)||bike?1:0
 return {x,y,s,i,rear,person,seat,down,up,path,chairX,chairY,arrive}
 })
 if(!N){g.setTransform(W/1920,0,0,H/1080,0,0);props.interior(l,t,p);g.resetTransform();return output.toDataURL("image/jpeg",.94).split(",")[1]}
 const focus=people[punch?listener:l.sip?ids.indexOf(l.owner):l.cameraMovement==='Reaction'?(speaker+1)%N:speaker]
 let zoom=v?1:close?(impact?1.75:l.sip?1.57:1.42)+.07*u:1+.035*u
 const framed=act&&!v&&!portrait
 if(framed)zoom=({Establishing:1,Seat:1,Pair:Math.abs(listener-speaker)>1?1.18:2.04,Close:2.53,Reaction:2.25,Object:2.37,Punchline:punch?2.15:1.67,Medium:1.47} as any)[shot]||1
 if(portrait)zoom=v?1.83:close?2.05:1.3
 const z=zoom*H/1080/(portrait?2.06:1)
 let cx=portrait?Math.min(1920-W/(2*z),Math.max(W/(2*z),v||close?focus.x:960)):960+Math.max(-960+W/(2*z),Math.min(960-W/(2*z),(focus.x-960)*(close?.94:0)))*(W/(2*z)>960?0:1)

 if(framed)cx=Math.max(960/zoom,Math.min(1920-960/zoom,shot==='Pair'&&listener>=0&&Math.abs(listener-speaker)===1?(focus.x+people[listener].x)/2:focus.x))
 // Protect the highest visible head, including the standing portion of a sit transition.
 const visible=people.filter(q=>Math.abs(q.x-cx)<W/(2*z)+q.s*42)
 const crown=Math.min(...visible.map(q=>q.y-q.s*(q.person.height+8)+q.s*q.person.drop*(q.down||q.up?0:q.seat)))
 const half=H/(2*z)
 const desired=focus.y+(l.seated?.includes(ids[focus.i])?213:96)
 const cy=framed?Math.max(half,Math.min(1080-half,crown+half-44)):v||!close?540:Math.min(crown+half-20,Math.max(Math.min(half,540),desired))
 const ox=W/2-z*cx,oy=H/2-z*cy
 const view=()=>g.setTransform(z,0,0,z,ox,oy)
 view()
 const dining=['chai','cafe'].includes(l.asset)
 if(dining)props.set(l.asset,t)
 else props.interior(l,t,p)
 if(v&&!bike){
 for(const x of [0,1860])box(x,-300,67,1200,'#222f40')
 box(-800,-990,3600,1066,'#202535');box(-600,74,3200,34,'#384353')
 for(let x of [697,1210])line(x,84,x+(x<960?-103:103),780,'#293645',36)
 box(-300,660,2640,580,'#262d40')
 for(const r of people)a.cabin(r.x,r.y,r.s,true,t)
 }
 const ordering=[...people].sort((x,y)=>Number(y.rear)-Number(x.rear))
 stage.scale.set(z);stage.position.set(ox,oy)
 let held:any=null
 for(const {x,y,s,i,person:b,seat,up,down,path,chairX,chairY,arrive} of ordering){
 const id=ids[i],speak=id===speakerActor,holder=id===l.owner&&!v,step=l.walk||speak&&['Run','Walk'].includes(l.action)
 stage.setChildIndex(b.root,N-1)
 b.root.position.set(x,y);b.root.scale.set(s)
 const floor=y+b.bottom*s
 const settling=act?down:l.sitGroup||speak&&l.action==='Sit'
 const seated=seat>0
 const chair=l.seated?.includes(id)||l.action==='Stand up'&&speak
 if((dining||l.seated?.length)&&(!l.walk||arrive))props.furniture({x:chairX,y:chairY,s,person:b},true)
 if(!l.asset&&!v&&(seated||['Sit','Stand up'].includes(speak?l.action:''))){box(x-78*s,floor-145*s,156*s,32*s,'#69443c',8);for(const side of [-1,1])box(x+side*60*s,floor-120*s,10*s,120*s,'#593934')}
 if(!v)oval(x,floor-4,s*86,s*9,'#49223144')
 let action=v?'Stand':up?'Stand up':settling?'Sit':step?l.action==='Run'?'Run':'Walk':holder?'Ask':speak?l.action:'Stand'
 const envelope=smooth(beat/.38)*smooth((l.duration-beat)/.43)
 const accent=act?.accent??l.duration*.4
 const hit=Math.exp(-(((beat-accent)/.39)**2))
 const lead=i===N-1?-1:i===0?1:listener<i?-1:1
 if(speak&&!holder&&!step&&!settling&&!up&&act&&action==='Stand')action=act.intent==='payoff'?'Reveal':act.intent==='probe'?'Ask':'Stand'
 let drive=v||l.sip&&holder?0:step?envelope:holder?l.grab&&l.prior!==id?smooth(p/.51):1:speak?envelope*(.28+.72*Math.exp(-(((p-.38)*5)**2))):0
 if(act&&speak&&!holder&&!step&&!v)drive=envelope*(.14+.68*hit+.18*(cue?.energy||0))
 const hands=(car||bike)&&i===driver?[-1,1].map(side=>[b.hx+side*(bike?54:48),b.hy+(bike?92:91)+side*2*Math.sin(t*2),1]):[]
 const delay=.19+((id*3+index)%5)*.086
 const respond=Math.exp(-(((beat-accent-delay)/.36)**2))
 const late=Math.exp(-(((beat-(l.duration-.55+delay*.45))/.32)**2))
 const reaction=speak?0:act?envelope*(i===listener?.78:.43)*(act.intent==='payoff'||act.intent==='alarm'?late*1.75:respond+.34*late):Math.exp(-(((beat-l.offset-l.endMs/1000-.05)/.36)**2))
 if(holder&&['Phone','Drink','Eat','Type','Cook'].includes(l.physical)){
 const high=l.physical==='Phone'||l.physical==='Drink'||l.physical==='Eat'
 hands[1]=[b.hx+(l.physical==='Phone'?34:17),b.hy+(high?45-31*drive:92+6*Math.sin(beat*5))]
 }
 if(holder&&l.props[0]==='phone'){
 const lift=l.grab?smooth(p/.34):l.release?1-smooth((p-.58)/.36):1
 hands[1]=[b.hx+53-22*lift,b.hy+113-74*lift,0,1]
 }
 const sipping=holder&&l.sip
 if(sipping&&speak)throw Error('Cannot speak with glass at mouth')
 const lift=sipping?smooth((p-.20)/.21)*smooth((.80-p)/.21):0
 const reach=sipping?smooth(p/.18)*smooth((1-p)/.18):0
 const gaze=(q:any)=>q?Math.sign(ids.indexOf(q.actor===id?q.acting?.listener??id:q.actor)-i):0
 const attention=prev?gaze(prev)+(gaze(l)-gaze(prev))*smooth(beat/.34):gaze(l)
 const look=attention*(1-.9*reach)
 const weight=Math.sin(t*(.79+.052*id)+id*2.71)
 const lean=(3.5*weight+look*(1.7+3*reaction)+lead*drive*2.6)*(1-reach)+Math.sin(Math.PI*seat)*3
 const roll=(.031*weight+.045*look+.065*reaction*lead)*(1-reach)
 const nod=lift*1.4+Math.sin(seat*Math.PI)*4+reaction*2.6*Math.sin((beat-accent-delay)*10)+drive*1.3
 const smile=speak?l.expression==='smile'||act?.intent==='delight'?.8*envelope:.2*drive:reaction*(act?.intent==='alarm'?.08:1)
 if(!v&&seat>0&&!step){
 for(const side of [-1,1]){
 const k=side>0?1:0
 if(hands[k]||holder&&k===1)continue
 const main=side===lead
 const emphasis=speak?drive*(main?1:action==='Reveal'?.64:.08):reaction*(main?.23:.1)
 const open=action==='Point'||action==='Reveal'||action==='Surprise'
 const rest=(l.asset?Math.min(119,(670-y)/s-b.drop-10):117)+2*Math.sin(t*1.22+id*3+k)
 const dx=side*(29+5*weight+emphasis*(open?32:-22))
 hands[k]=[b.hx+side*57*(1-seat)+seat*dx,b.hy+145*(1-seat)+seat*(rest-emphasis*(action==='Point'?56:39)),1,0,0,l.asset?seat*(1-emphasis):0,smooth(seat/.42)]
 }
 }
 if(sipping){
 const rest=(670-y)/s-seat*b.drop-15
 const start=[b.hx+38,b.hy+rest+6]
 const rx=52-44*lift,ry=rest*(1-lift)+(b.mouth+13)*lift
 hands[1]=[start[0]*(1-reach)+(b.hx+rx)*reach,start[1]*(1-reach)+(b.hy+ry)*reach,1,reach>.99?2:0,lift,1]
 }
 if(!step&&!holder&&!settling&&!up&&speak)action=gesture(l.text,action)
 const body:any={seat,lean:lean+(path?-3*path.weight:0),roll,nod,smile,step,gait:path,vehicle:v,transition:up||down}
 const grips=b.update(t,speak||holder||step||settling||up,speak?cue:null,step?beat+i*.13:beat,action,drive,reaction,speak?l.expression:'neutral',holder?1:lead,!!bike||!!seated,hands,speak&&l.physical==='Look'?Math.sin(beat*3):speak&&l.physical==='Turn'?2*smooth(p/.45)-1:look,act?body:undefined)
 if(holder){const q=grips[1];held={x:x+s*q.x,y:y+s*q.y,digits:body.trace?.joints[1].digits}}
 if(body.trace){
 const {bones:d,legsIK,shift,body:offsets,joints}=body.trace
 const limbs=legsIK.map((leg:any,k:number)=>{
 const side=k?1:-1,foot=leg.foot,el=joints[k].elbow()
 const points=[[side*(b.hx-b.ax),b.ay-b.hy+offsets[k]],[el.x,el.y],[grips[k].x,grips[k].y],[side*d.hipX+shift,d.hip-b.hy+offsets[k]],[side*d.kneeX+leg.kx,d.knee-b.hy+leg.ky],[side*d.footX+(foot?.x||0),d.ankle-b.hy+(foot?.y||0)],[side*d.footX+(foot?.x||0),b.bottom+(foot?.y||0)]].map(([u,w])=>[x+s*u,y+s*w])
 return {points,contact:foot?.contact??true,bend:leg.bend,target:hands[k]?[x+s*(hands[k][0]-b.hx),y+s*(hands[k][1]-b.hy+offsets[k])]:null}
 })
 telemetry.push({id,state:sipping?lift>.98?'Sip':reach>.99?'Grip':p<.5?'Reach':'Release':path?'Walk '+path.index:action,seat,limbs,attached:sipping&&reach>.99?limbs[1].points[2]:null})
 }
 if(!Number.isFinite(floor))throw Error('Invalid body or speaker track')
 if(!v&&floor>1010)throw Error('Lost ground contact')
 if(bike){oval(x,y-5*s,48*s,55*s,'#22334b');box(x-63*s,floor-5,126*s,14,'#282a31',7)}
 }
 for(const r of ordering)draw(r.person.root)
 if(v==='Bus'||v==='Train'){
 const bus=v==='Bus'
 box(-600,864,3200,980,bus?'#15596a':'#294769',40)
 for(let x=38;x<2020;x+=456){
 box(x,889,414,322,bus?'#287e85':'#416d95',24)
 box(x+46,911,322,42,'#213d52',15)
 if(bus){line(x,60,x,937,'#edb443',16);line(x+122,56,x+122,177,'#fbbe43',8);oval(x+122,176,36,27,'#ebb03d');oval(x+122,176,24,16,'#c9e6ed')}
 else{box(x,21,388,34,'#f8e6ad',12);box(x,84,415,21,'#a7b9c6')}
 }
 }else if(car){
 if(car&&N>2){box(706,759,508,194,'#2c3041',44);box(727,773,466,100,'#424758',34);line(760,801,1160,801,'#6e7078',4)}
 for(const r of people.filter(q=>!q.rear)){const dir=r.i===0?-1:1;line(r.x+dir*69*r.s,r.y+10*r.s,r.x-dir*12*r.s,r.y+151*r.s,'#172335c9',15*r.s/2)}
 if(car){const d=people[driver];a.cabin(d.x,d.y+103*d.s,d.s,false,t)
 for(const side of [-1,1]){
 const gx=d.x+side*48*d.s,gy=d.y+(92+side*2*Math.sin(t*2))*d.s
 oval(gx,gy,8*d.s,10*d.s,'#b96d46')
 for(let j=0;j<4;j++)oval(gx-side*3*d.s,gy+(j-1.5)*4*d.s,7*d.s,2.45*d.s,'#f1ad79',.08*side)
 }}
 box(-500,878,2920,1070,'#172233',53);box(-500,891,2920,26,'#576775',12)
 box(751,920,418,203,'#0d1723',23);box(771,940,378,161,'#31576a',11)
 for(let i=0;i<7;i++)line(787+i*43,960,837+i*43,1080,'#699399',4)
 line(792,1044,1060,966,'#e5ae58',9)
 for(const x of [218,1416]){box(x,956,282,78,'#0e151c',12);for(let j=0;j<4;j++)box(x+11,967+j*15,260,6,'#53626e')}
 box(810,74,300,66,'#172031',19);box(827,89,266,37,'#91b9be',12)
 }
 if(bike){for(const r of people){oval(r.x,r.y-33*r.s,46*r.s,20*r.s,'#192a41');box(r.x-45*r.s,r.y-27*r.s,90*r.s,8*r.s,'#ee664b',6)}
 const d=people[0];a.bike(d.x,d.y+127*d.s,(1024-d.y-127*d.s)/191,t)}
 if(!dining)props.foreground(l,people)
 else props.service(l,people.map(q=>q.arrive?{...q,x:q.chairX,y:q.chairY}:q),held,t,p)
 if(!l.sip&&held&&l.props[0]&&(!l.release||p<.88)){
 const q=people[ids.indexOf(l.owner)]
 const f=l.release?1-smooth(p/.64):l.grab&&l.prior!==l.owner?smooth(p/.32):1
 if(l.give&&l.prior!=null&&p<.58){
 const from=people[ids.indexOf(l.prior)],d=smooth(p/.58)
 held.x=held.x*d+(from.x+44*from.s)*(1-d)
 held.y-=86*Math.sin(d*Math.PI)
 }
 if(['phone','laptop','bag','money'].includes(l.props[0]))props.stamp(l.props[0],held.x,held.y+20,l.props[0]==='phone'?82:205)
 else props.stamp(l.props[0]==='food'?'biscuit':l.props[0],held.x*f+(q.x+149)*(1-f),held.y*f+(q.y+127*q.s)*(1-f)+(l.props[0]==='bouquet'?26:0),l.props[0]==='bouquet'?196:102)
 }
 
 if(l.environment.light==='night')box(-800,-700,3600,2800,'#1125575e')
 if(l.environment.weather==='rain'&&!v)for(let j=0;j<190;j++){let x=(j*137)%2000,y=(j*71+t*810)%1340-170;line(x,y,x-7,y+27,'#ffffff70',3)}
 if(debug)for(const r of telemetry){
 line(0,1006,1920,1006,'#37ffa6',2)
 for(const {points,contact,target} of r.limbs){
 points.forEach(([x,y]:number[],k:number)=>{
 if(k&&k!==3)line(points[k-1][0],points[k-1][1],x,y,'#02caff',4)
 oval(x,y,6,6,k===6&&contact?'#00ff77':'#fff')
 })
 if(target)oval(target[0],target[1],7,7,'#ff4353')
 }
 if(r.attached)oval(r.attached[0],r.attached[1],9,9,'#ffd900')
 g.font='32px sans-serif';g.fillStyle='white';g.fillText(r.state,r.limbs[0].points[0][0],115)
 }
 g.resetTransform()
 return output.toDataURL('image/jpeg',.94).split(',')[1]
 }
 // Prime font rasterization and Pixi local transforms before seek checks.
 setTime(0);setTime(1/30)
 return {used:()=>Array.from((assets as any).used),setTime,telemetry,dispose:()=>app.destroy(true,{children:true,texture:true,textureSource:true})}
}