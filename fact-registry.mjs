const rules=[
 {id:'approximate',source:/\b(?:about|approximately|around|nearly|roughly|close to)\b/i,english:/\b(?:about|approximately|around|nearly|roughly|close to|almost)\b/i,tamil:/சுமார்|ஏறத்தாழ|கிட்டத்தட்ட|தோராயமாக/},
 {id:'majority',source:/\b(?:most|majority|much of)\b/i,english:/\b(?:most|mostly|majority|much|primarily|mainly|largely)\b/i,tamil:/பெரும்பால|பெரும்பகுதி|பெருமள|முக்கியமாக/},
 {id:'some',source:/\b(?:some|many|several|a few|numerous)\b/i,english:/\b(?:some|many|several|a few|numerous|multiple|certain)\b/i,tamil:/பல|சில|ஒருசில|ஏராள|நிறைய|குறிப்பிட்ட/},
 {id:'uncertainty',source:/\b(?:may|might|could|possibly|perhaps|hypothesized|believed to)\b/i,english:/\b(?:may|might|could|possibly|perhaps|hypothesized|believed|thought to)\b/i,tamil:/லாம்|கூடும்|வாய்ப்பு|கருத|இருக்கலாம்|என நம்பப்படுகிறது/},
 {id:'condition',source:/\b(?:if|when|unless|only if|except|provided that)\b/i,english:/\b(?:if|when|unless|only if|except|provided that)\b/i,tamil:/என்றால்|போது|இல்லையெனில்|மட்டுமே|தவிர|நிபந்தனை/}
]

export function factIdForQuote(value){
 let hash=2166136261
 for(const char of value){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619)}
 return 'F'+(hash>>>0).toString(16).padStart(8,'0').toUpperCase()
}

function extractRequirements(quote){
 const qualifiers=rules.filter(rule=>rule.source.test(quote)).map(rule=>rule.id)
 const alternatives=/\b(?:or|either|alternatively|versus)\b|அல்லது|இரண்டில்/i.test(quote)
 const numbers=[...quote.matchAll(/\d[\d,]*(?:\.\d+)?\s*(?:%|percent|kilometers?|miles?|hours?|minutes?|seconds?|degrees?|years?|days?)?/gi)].map(match=>match[0].trim()).filter(Boolean)
 return {qualifiers,alternatives,numbers}
}

export function buildFactRegistry(rows,source,outlineFacts=[]){
 const facts={},sceneFacts=[]
 for(const outlineFact of outlineFacts||[]){
  if(!outlineFact||typeof outlineFact.id!=='string'||typeof outlineFact.quote!=='string'||!outlineFact.quote.trim())throw Error('Master outline contains an invalid source fact.')
  facts[outlineFact.id]={...outlineFact,source:source||outlineFact.source,mandatory:outlineFact.mandatory!==false}
 }
 rows.forEach((row,index)=>{
  const quote=typeof row[4]==='string'?row[4].trim():''
  if(!quote)throw Error('Scene '+(index+1)+' is missing its source quotation.')
  const meta=row[8]&&typeof row[8]==='object'?row[8]:{}
  const linked=Array.isArray(meta.factIds)?meta.factIds.filter(id=>facts[id]):[]
  const id=linked[0]||factIdForQuote(quote)
  if(!facts[id]){
   const requirements=extractRequirements(quote)
   facts[id]={id,meaning:quote,quote,conditions:requirements.qualifiers.includes('condition')?['Preserve the source condition.']:[],alternatives:requirements.alternatives?['Preserve each source alternative.']:[],numbers:requirements.numbers,qualifications:requirements.qualifiers,source,mandatory:index>0}
  }else if(index>0)facts[id].mandatory=true
  meta.sceneId=meta.sceneId||'scene-'+String(index+1).padStart(3,'0')
  meta.chapterId=meta.chapterId||'chapter-01'
  meta.factIds=linked.length?linked:[id]
  row[8]=meta
  for(const factId of meta.factIds)if(facts[factId]&&factId===id)facts[factId].mandatory=true
  sceneFacts.push({sceneId:meta.sceneId,chapterId:meta.chapterId,factIds:meta.factIds})
 })
 return {facts:Object.values(facts),scenes:sceneFacts}
}

export function validateFactCoverage(rows,registry){
 const covered=new Set(rows.flatMap(row=>Array.isArray(row[8]?.factIds)?row[8].factIds:[]))
 const missing=(registry?.facts||[]).filter(fact=>fact.mandatory&&!covered.has(fact.id))
 if(missing.length)throw Error('Required source facts are not covered by any scene: '+missing.map(fact=>fact.id).join(', '))
 for(const row of rows){
  const ids=row[8]?.factIds||[]
  if(ids.some(id=>!registry.facts.some(fact=>fact.id===id)))throw Error('Scene '+row[8]?.sceneId+' references an unknown source fact.')
 }
 return true
}

export function requiredLanguageChecks(registry,factIds){
 const chosen=new Set(factIds||[])
 return (registry?.facts||[]).filter(fact=>chosen.has(fact.id)&&fact.mandatory)
}
