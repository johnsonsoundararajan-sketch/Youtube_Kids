// All cues are derived from story and PCM. Seeking must give the same performance.
export function block(plan){
 const {lines,cast}=plan
 for(const [i,l] of lines.entries()){
 if(!l.sip)continue
 if(!l.asset)throw Error('Drinking needs a table with matching glass artwork')
 if(l.actor!==l.owner && l.duration>=2.1)continue
 const owner=l.owner
 const next=lines.slice(i+1).find(q=>q.location!==l.location||q.actor!==owner&&q.owner==null&&!q.grab&&!q.walk&&q.duration>=2.1&&!['Sit','Stand up'].includes(q.action))
 if(!next||next.location!==l.location||next.sip)throw Error('A sip needs a separate listener beat of at least 2.1 seconds')
 Object.assign(l,{sip:false,grab:false,release:false,owner:null,props:[],physical:l.action,propInteraction:null})
 Object.assign(next,{sip:true,grab:true,release:true,owner,props:['cup'],physical:'Drink',propInteraction:'Reach, lift, sip, return'})
 }
 for(const [i,l] of lines.entries()){
 const prev=lines[i-1],next=lines[i+1],question=/[?]|ஏன்|எப்படி|என்ன|எதுக்கு|எங்க/.test(l.text)
 const intent=i===lines.length-1?'payoff':l.sip?'offer':/ஐயோ|அடடா|oops|forgot/i.test(l.text)?'alarm':/சூப்பர்|அருமை|great|excellent/i.test(l.text)?'delight':question?'probe':/ஆனா|but |actually/i.test(l.text)?'contrast':'explain'
 const listener=[next?.actor,prev?.actor,...cast].find(id=>id!=null&&id!==l.actor)??l.actor
 const stress=(l.segments||[]).filter(s=>s.vowel&&s.startMs>220&&s.endMs<l.duration*920)
 const seed=Array.from(l.text).reduce((a,c)=>(a*31+c.codePointAt(0))%991,l.actor+7)
 const vowel=stress[Math.floor(stress.length*(question?.66:.29+seed%31/100))]
 const accent=vowel?l.offset+(vowel.startMs+vowel.endMs)/2000:l.duration*.45
 const prior=prev?.location===l.location?prev.seated||[]:[]
 const entering=l.seated.filter(id=>!prior.includes(id)),leaving=prior.filter(id=>!l.seated.includes(id))
 const shot=l.vehicle?'Tracking':l.walk||!prev||prev.location!==l.location?'Establishing':entering.length||leaving.length?'Seat':l.sip?'Object':intent==='payoff'?'Punchline':l.shot==='Close'||intent==='alarm'?'Close':prev?.sip||intent==='delight'?'Reaction':question?'Pair':seed%3?'Medium':'Close'
 l.acting={intent,listener,seed,accent,entering,leaving,shot}
 }
}
