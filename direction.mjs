import {direct} from './motion.mjs'
const lex={
'Coffee shop':/coffee (shop|house)|café|cafe|காபி(?:க்)?\s*கடை|காபி ஷாப்/i,Supermarket:/supermarket|grocery|சூப்பர் மார்க்கெட்|மளிகை/i,
'Flower shop':/flower\s*(shop|stall|store|market)|florist|பூ(?:க்)?\s*கடை|மலர் கடை/i,
'Tea shop':/tea (shop|stall)|டீ(?:க்)?\s*கடை|தேநீர் கடை/i,
'IT company':/IT company|software office|ஐடி கம்பெனி/i,
'Bus stop':/bus stop|பஸ் ஸ்டா|பேருந்து நிலைய/i,
'Railway station':/(train|railway) station|ரயில் நிலைய/i,
Airport:/airport|விமான நிலைய/i,Classroom:/classroom|வகுப்பறை/i,College:/college|கல்லூரி|காலேஜ்/i,
Kitchen:/kitchen|சமையலறை|கிச்சன்/i,Bedroom:/bedroom|படுக்கையறை/i,Room:/living room|வீட்|hall\b|வீடு/i,
Office:/office|அலுவலக|ஆபீஸ்/i,Restaurant:/restaurant|hotel|ஹோட்டல்|உணவக/i,
Mall:/mall\b|மால்|வணிக வளாக/i,Cinema:/cinema|theatre|theater|தியேட்டர்/i,
Beach:/beach|கடற்கரை|பீச்/i,Park:/\bpark\b|பூங்கா/i,Village:/village|கிராம/i,
Highway:/highway|நெடுஞ்சாலை/i,Street:/street|road|தெரு|ரோடு|சாலை/i}
export const places=Object.keys(lex)
const vehicles={Car:/\bcar\b|கார்|கார்ல|காரில|காரை/i,Bike:/\bbike\b|motorcycle|பைக்|பைக்ல|மோட்டார்/i,Bus:/\bbus\b|பஸ்ல|பேருந்தில்/i,Train:/\btrain\b|ரயில்ல|ரயிலில்/i}
const find=(map,t)=>Object.keys(map).find(k=>map[k].test(t))
const cues=[
 [/bouquet|பூங்கொத்து|பூச்செண்டு|ரோஜா|மல்லி|flowers?/i,'bouquet'],[/phone|போன்|போனை|மொபைல்/i,'phone'],[/laptop|லேப்டாப்/i,'laptop'],[/drinking|coffee|தேநீர்|காபி|டீ குடி/i,'cup'],[/eating|சாப்பிடு/i,'food'],[/cooking|சமைக்கி/i,'pan'],[/shopping|பை வாங்க/i,'bag']]
export function directStory(plan,raw){
 let location=plan.place==='Auto'?null:plan.place,dest=null,mode=null,ride=null,owner=null,item=null,weather='clear',light='day'
 const full=raw.map(l=>l.text).join(' ')
 const first=raw.map(l=>find(lex,l.text)).find(Boolean),trip=find(vehicles,full)
 const kitchen=/strainer|வடிகட்ட|சீவுற|சமையல்|utensil/i.test(full)
 const setting=first|| (kitchen?'Kitchen':/tea stall|டீக்கடை/.test(full)?'Tea shop':/desk|meeting|manager|மீட்டிங்|மேனேஜர்/i.test(full)?'Office':null)
 const cast=plan.cast, seated=new Set()
 for(const [i,l] of plan.lines.entries()){
 const r=raw[i],t=l.text,h=r.direction||{}
 if(h.location && h.location!=='Auto' && !places.includes(h.location))throw Error('Unsupported location '+h.location)
 const stated=t.match(/(?:we.re at |we are at |in the |at the |inside the )([a-z ]{2,24}?)(?:[.!?,]|$)/i)?.[1]
 const mention=places.includes(h.location)?h.location:find(lex,t)||t.match(/\b(?:at|inside|in the|to the) ([a-z ]{2,22}(?:store|shop|museum|hospital|library|bakery|market|gym|bank))\b/i)?.[1]||stated
 const transport=find(vehicles,t)
 const hypothetical=/would|could|maybe|not driving|don.t drive|haven.t|if we|wish|shall|let.s|போகவில்லை|போகலாமா|வேணாம்|tomorrow|later|நாளை|நாளைக்கு|வேண்டாம்|போகலாமா|போவோமா|போகணும்|shall|let.s go|should we|want to/i.test(t)
 const arrived=h.phase==='arrive'||/arrived|we.re here|we made it|parked|got off|நிறுத்திட்டோம்|reached|வந்தாச்சு|சேர்ந்தாச்சு|வந்துட்டோம்|இறங்கிட்டோம்|போய் சேர்ந்தோம்/i.test(t)
 const inside=h.phase==='inside'||/we.re (at|inside)|inside the|இங்க இருக்க|கடைக்குள்ள வந்த|இங்க பாரு/i.test(t)
 const going=h.phase==='travel'||/\b(driving|riding|on our way|travelling|traveling|in the car|on the bike|in the bus|on the train|on the bus|aboard|passenger)\b|ஓட்டிட்டு|போயிட்டு|போறோம்|ஓட்டுற|பயணம்|மெதுவா ஓட்டு|வேகமா போ|கார்ல போற|பைக்கில் போற|பயணிக்கிற|ஓட்டிக்கிட்டு/i.test(t)
 const discuss=h.phase==='discuss'||hypothetical||/destination|going to the|where to|எங்க போ|போகலாம்|செல்லலாம்|போவோம்/i.test(t)
 if(mention&&(discuss||going||ride)&&!arrived&&!inside&&!/^(?:a |the )?(?:car|train|bus|bike)$/i.test(mention))dest=mention
 if(!location)location=h.phase==='discuss'||discuss||going||ride?'Street':mention||(trip?'Street':plan.category==='College comedy'?'College':setting||'Unspecified')
 if(transport&&!/bus stop|பஸ் ஸ்டா/i.test(t))mode=transport
 if(Object.hasOwn(vehicles,h.vehicle))mode=h.vehicle
 if((arrived&&!hypothetical)||inside&&!going||(!hypothetical&&ride&&dest==='Flower shop'&&/pick up|buy this|வாங்கிட்டேன்/.test(t))){
 location=mention||dest||location;ride=null;dest=null
 }else if(going&&!hypothetical&&mode)ride=mode
 else if(!ride&&mention&&!discuss&&!going&&(/at the|இங்கே|உள்ளே|இப்போ/i.test(t)||h.phase==='inside'))location=mention
 if(/night|இரவு|ராத்திரி/i.test(t))light='night'
 if(/morning|காலை/i.test(t))light='day'
 if(/மழை|raining/i.test(t))weather='rain'
 if(/rain stopped|மழை நின்ற/i.test(t))weather='clear'
 const place=ride?ride+' travel':location
 const dining=['Coffee shop','Tea shop','Restaurant'].includes(place)
 const sip=dining&&!hypothetical&&!/don't drink|not drinking|குடிக்காத/i.test(t)&&/குடிச்ச|குடிக்கி|குடிப்ப|sip|drink (my|the|tea|coffee)/i.test(t)
 const phase=ride?'travel':arrived?'arrive':discuss?'discuss':'interact'
 l.decor=kitchen&&place==='Kitchen'?[...(/strainer|வடிகட்ட/i.test(full)?['strainer']:[]),...(/peeler|சீவுற/i.test(full)?['peeler']:[]),...(/phone|போன்/i.test(full)?['phone']:[])]:[]
 const prop=sip?'cup':cues.find(([re])=>re.test(t))?.[1]
 const grab=sip||prop!=='cup'&&!ride&&!discuss&&!arrived&&prop&&(/pick|hold|buy|take|give|drink|eat|cook|using|எடுக்|எடுத்|பிடி|வாங்கி|கொடுக்|குடி|சாப்பிடு|சமைக்கி|பாரு|காட்டு/i.test(t)||h.phase==='handle')
 const prior=owner
 if(grab){item=prop;owner=sip&&/பாரு|try/i.test(t)&&i?raw[i-1].actor:l.actor}
 const give=!sip&&owner!=null&&/give you|hand you|இந்தா|வாங்கிக்கோ/i.test(t)&&cast.length>1
 if(give)owner=cast[(cast.indexOf(owner)+1)%cast.length]
 const locChange=plan.lines[i-1]?.location!==place
 const walk=!ride&&!hypothetical&&(arrived||/walking|நடந்து|entering|வெளியேற|leaving the|walk in|walk out/i.test(t))
 const release=sip||item==='phone'&&owner!==null&&/படி|பணம்|நம்பரை|put away/i.test(t)||owner!==null&&/put .*down|put .*back|set .*down|கீழே வை|வச்சுடு|அங்கேயே வை/i.test(t)
 
 const action=ride?'Sit':walk?'Walk':dining&&/உட்கார|sit down/i.test(t)?'Sit':grab?'Ask':r.action==='Auto'?(/ஐயோ|அடடா|என்னோட பழைய|இல்லையா/.test(t)?'Surprise':/சந்தேகம்|கணக்கு|யோசனை/.test(t)?'Confusion':/போர்டை|பக்கத்து|எதிர்ல|அங்க /.test(t)?'Point':/சொன்னாரு|கிடைச்சாச்சு|அருமை|சூப்பர்/.test(t)?'Nod':/இலவசம்|இரட்டிப்பு|அவரு கடை/.test(t)?'Reveal':direct(l,place,i)):r.action
 const sitGroup=action==='Sit'&&!ride&&dining&&/உட்காரலாம்|let.s sit/i.test(t)
 if(sitGroup)cast.forEach(id=>seated.add(id));else if(action==='Sit'&&!ride)seated.add(l.actor)
 if(action==='Stand up')seated.delete(l.actor)
 if(walk||ride)seated.clear()
 const camera=sip?'Medium':ride?'Tracking':walk?'Wide':!i||locChange?'Establishing':i===raw.length-1?'Punchline':grab?'Medium':i%6===3?'Reaction':i%4===0||i%6===5?'Medium':l.shot==='Close'?'Close':'Ensemble'
 const physical=sip?'Drink':ride?ride==='Bike'?'Ride':ride==='Car'?'Drive':'Passenger':walk?'Approach':give?'Give':release?'Release':grab?({cup:'Drink',food:'Eat',pan:'Cook',phone:'Phone',laptop:'Type',bag:'Shop'})[item]||'Pick up':/look around|சுற்றி பார்/i.test(t)?'Look':/turn around|திரும்பு/i.test(t)?'Turn':action
 const positions=cast.map((actor,k)=>({actor,slot:k,x:(k+.5)/cast.length,pose:ride||seated.has(actor)?'Seated':walk?'Walk':l.actor===actor?action:'Listen'}))
 if(ride==='Bike'&&cast.length>2)throw Error('Only two riders fit the available motorcycle rig. Choose car travel for a larger group.')
 if(ride==='Car'&&cast.length>5)throw Error('This car only seats five.')
 Object.assign(l,{location:place,backgroundId:place,environment:{light,weather,description:place+' · '+light+' · '+weather},purpose:phase,destination:dest,vehicle:ride,positions,startingPoses:plan.lines[i-1]?.endingPoses||positions.map(p=>p.pose),endingPoses:positions.map(p=>walk?'Stand':p.pose),cameraMovement:camera,transition:locChange?'Cut':'Continuous',action,walk,owner,prior,sip,sitGroup,release,seated:[...seated],physical,grab:!!grab,give,props:item?[item]:[],environmentMotion:ride?'Road parallax':weather==='rain'?'Rain':'Breeze',door:/open.*door|கதவை திற/i.test(t)})
 if(release){item=null;owner=null}
 l.asset=place==='Tea shop'?'chai':place==='Coffee shop'?'cafe':null
 l.assets=[]
 l.propInteraction=sip?'Reach, grasp, lift, sip, lower and release':physical
 if(!place||!positions.some(p=>p.actor===l.actor)||ride&&positions.some(p=>p.pose!=='Seated')||grab&&!l.props.length)throw Error('Incomplete scene '+(i+1))
 }
 plan.cinema=true
 validateDirection(plan)
}

export function validateDirection(plan){
 for(const [i,l] of plan.lines.entries()){
 if(l.vehicle&&(!['Car','Bike','Train','Bus'].includes(l.vehicle)||l.location!==l.vehicle+' travel'||l.positions.some(p=>p.pose!=='Seated')))throw Error('Vehicle seating mismatch at scene '+(i+1))
 if(l.walk&&l.action!=='Walk'||l.backgroundId!==l.location||l.positions.some(x=>!plan.cast.includes(x.actor)))throw Error('Scene continuity mismatch at '+(i+1))
 if(l.owner!=null&&(!plan.cast.includes(l.owner)||!['phone','bag','pan','laptop','cup','food','bouquet'].includes(l.props[0])))throw Error('Missing prop rig at '+(i+1))
 if(l.sceneId!==plan.id+'-'+(i+1))throw Error('Scene identity mismatch')
 }
}
