import {lessons} from './lessons.mjs'
import {config} from './neural.mjs'
import registry from './registry.json' with {type:'json'}
import {resolveStoryIllustration} from './illustration-registry.mjs'
import {ALL_VALID_ELEMENTS, validateElements, normalizeExpression, inferLayout} from './element-registry.mjs'
const illustrations={carFront:/\bcar\b|கார்/i,phone:/\b(?:phone|smartphone)\b|தொலைபேசி|மொபைல்/i,computer:/computer|கணினி/i,laptop:/laptop|மடிக்கணினி/i,fruit:/\bapple fruit\b|ஆப்பிள் பழ/i,kettle:/kettle|கெட்டில்/i,fan:/\bfan\b|மின்விசிறி/i,plant:/\bplant\b|செடி/i,bike:/motorcycle|மோட்டார் சைக்கிள்/i,cloud:/\bclouds?\b|மேகங்/i}
const science=['sun','spectrum','earth','scatter','wave','contrast','eye','sky']
const aims={sun:[245,343],spectrum:[545,371],earth:[853,397],scatter:[630,403],wave:[740,602],contrast:[625,390],eye:[890,550],sky:[650,397],triangle:[480,456],double:[800,380],rectangle:[750,438],equation:[660,443],map:[570,435],orbit:[610,454]}
function figure(text){
 if(/timeline|காலவரிசை/i.test(text))return 'timeline'
 if(/map of|world map|வரைபடம்/i.test(text))return 'map'
 if(/process|செயல்முறை/i.test(text))return 'flow'
 if(/blue sky|sky blue|வானம்.*நீல/i.test(text))return 'sky'
 if(/wavelength|அலைநீளம்/i.test(text))return 'wave'
 if(/solar system|சூரிய குடும்ப/i.test(text))return 'orbit'
 if(/scattering|ஒளிச்சிதறல்/i.test(text))return 'scatter'
 if(/triangle|முக்கோண/i.test(text))return 'triangle'
 if(/\d+\s*[+×=]/.test(text))return 'puzzle'
 if(/→|then |அடுத்து/.test(text))return 'flow'
 return 'highlight'
}
function subject(topic){
 if(/^(?:why (?:does an? (?:airplane|aeroplane)|do (?:planes|airplanes)) fly|how (?:does an? (?:airplane|aeroplane)|do planes) fly|விமானம் எப்படி.*பற.*)[?]?$/i.test(topic.trim()))return 'flight'
 if(/(?:four|4).*bridge.*17|பால.*17|17.*பால/i.test(topic))return 'bridge'
 if(/^(?:how does (?:the )?internet work|இணையம் எப்படி இயங்குகிறது)\??$/i.test(topic.trim()))return 'web'
}
const types='flight web bridge sun spectrum earth scatter wave contrast eye sky triangle double rectangle equation flow comparison bar line pie timeline orbit experiment force puzzle solution map highlight'.split(' ')
export async function lesson({topic='',category,language,duration,cast,script='',revision=''}) {
 const tamil=language==='Tamil',actor=cast[0]
 let rows
 if(script.trim())rows=script.trim().split(/\n+|(?<=[.?!])\s+/).filter(Boolean).map(t=>{
 const words=t.split(/\s+/)
 return [words.slice(0,3).join(' '),t,figure(t),'',words.slice(3,7)]})
 else if(tamil&&duration===30&&!revision&&subject(topic))rows=lessons[subject(topic)]
 else if(tamil&&duration===30&&/^(why is the sky blue\??|வானம் ஏன் நீல.*)$/i.test(topic.trim())&&!revision)rows=lessons.sky
 else if(tamil&&duration===15&&/^(triangle area|area of a triangle|முக்கோணத்தின் பரப்பளவு)$/i.test(topic.trim())&&!revision)rows=lessons.triangle
 else{
 const key=config()
 if(!key)throw Error('Free lesson generation unavailable. Retry or use a custom script.')
 const prompt='Explain '+JSON.stringify(topic||category)+' in conversational '+(tamil?'Tamil in Tamil Unicode':'English')+'. Return JSON {rows:[[short heading,narration,diagram,latex,labels,values]]}. Use '+Math.round(duration*(tamil?1.6:2.2))+' total spoken words across '+Math.max(3,Math.round(duration/3.8))+' unique short beats under 130 characters each. Curiosity question, setup, steps, visual demonstration, insight, conclusion. Check facts, no unsupported numbers. Diagram must match narration. Choose '+types.slice(3).join(', ')+'. latex string only for equation. labels array of 2-4 short terms for the actual process or comparison. values array of true nonnegative numeric values only for charts. Use highlight for other topics. '+revision
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:.25}}),signal:AbortSignal.timeout(90000)})
 if(!r.ok)throw Error('Free lesson generation unavailable ('+r.status+'). Retry later.')
 rows=JSON.parse((await r.json()).candidates[0].content.parts.at(-1).text).rows
 }
 if(!rows?.length||rows.length>180)throw Error('Invalid lesson length')
 return rows.map(([heading,text,type,formula,labels,values],i)=>({actor,text,action:i%3===0?'Ask':'Point',expression:i===0?'curious':i===rows.length-1?'smile':'neutral',shot:'Two shot',board:clean({heading,type,formula,labels,values})}))
}
function clean(b){
 const rawType=b?.type||'highlight'
 if(!b||(!ALL_VALID_ELEMENTS.has(rawType)&&!Array.isArray(b.elements))||!b.heading)throw Error('Incomplete board diagram. Regenerate the lesson.')
 const labels=Array.isArray(b.labels)?b.labels.slice(0,4).map(s=>String(s).slice(0,40)):[]
 const values=Array.isArray(b.values)?b.values.slice(0,4).map(Number):[]
 if(['pie','bar','line'].includes(rawType)&&(!values.length||values.length!==labels.length||!values.every(v=>Number.isFinite(v)&&v>=0)||!Math.max(...values)))throw Error('Chart needs matching values and labels')
 const elements=Array.isArray(b.elements)&&b.elements.length?validateElements(b.elements):undefined
 const image=typeof b.image==='string'&&Object.hasOwn(registry,b.image)?b.image:null
 if(b.image&&!image)throw Error('Unregistered ready-made illustration: '+b.image)
 const layout=b.layout|| (elements?inferLayout({...b,elements}):undefined)
 return {type:rawType,heading:String(b.heading).slice(0,65),labels,values,formula:String(b.formula||'').slice(0,120),...(elements?{elements}:{}),...(image?{image}:{}),...(layout?{layout}:{}),...(b.expression?{expression:normalizeExpression(b.expression)}:{})}
}
export function instruct(plan,raw){
 if(plan.cast.length!==1||raw.some(l=>l.actor!==plan.cast[0]))throw Error('Choose one presenter')
 plan.cinema=true;plan.library={}
 const source={
 sky:'https://spaceplace.nasa.gov/blue-sky/en/',
 flight:'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/what-is-lift/',
 web:'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works',
 triangle:'Two congruent right triangles form a rectangle',
 bridge:'Verified torch crossings with maximum pair time'
 }
 const topic=Object.keys(lessons).find(k=>lessons[k].length===raw.length&&lessons[k].every((r,i)=>r[1]===raw[i].text&&r[2]===raw[i].board?.type&&!raw[i].edited))
 plan.evidence=topic?{topic,source:source[topic]}:{status:'Unreviewed narration. Check facts and illustrations before publishing.'}
 if(topic==='sky')plan.evidence.dispersion='https://openstax.org/books/university-physics-volume-3/pages/1-5-dispersion'

 plan.lines.forEach((l,i)=>{
 const board=clean(raw[i].edited?{heading:l.text.split(/\s+/).slice(0,3).join(' '),type:figure(l.text),labels:l.text.split(/\s+/).slice(3,6)}:raw[i].board)
 if(plan.explain?.episode){
 board.model=raw[i].board.model;board.step=i;board.total=raw.length
 plan.evidence={source:plan.explain.source}
 }
 board.image=resolveStoryIllustration(board.image,[l.text,board.heading,...board.labels].join(' '),board.elements||[])
 const reviewed=lessons[board.type]
 if(['flight','web','bridge'].includes(board.type)){
 const step=reviewed.findIndex(r=>r[1]===l.text)
 if(step<0||step!==i)throw Error('Diagram does not match reviewed narration')
 board.step=step
 }
 if(board.type==='web')board.image='laptop'
 const asset=board.type==='highlight'&&Object.keys(illustrations).find(id=>illustrations[id].test(l.text))
 if(asset&&!board.model)board.image=asset
 const prev=plan.lines[i-1]?.board
 board.group=science.includes(board.type)?'optics':['triangle','double','rectangle'].includes(board.type)?'geometry':board.type
 board.context=prev?.group===board.group?[...new Set([...prev.context,prev.type])]:[]
 if(!topic&&!board.elements?.length&&board.group==='optics'&&!/sun|solar|spectrum|prism|sky|scattering|sunlight|சூரிய|வானம்|ஒளி|நிறமாலை|வளிமண்டல/i.test(raw.map(r=>r.text).join(' '))){
 board.type=board.group='highlight';board.context=[]
 }
 const resources=['cloud','shelves','plant']
 if(board.model==='moon')resources.push('earth')
 if(board.model==='light'||board.model==='mercury')resources.push('solar','earth')
 if(board.model==='gps')resources.push('phone')
 if(board.image)resources.push(board.image)
 if(board.group==='optics'||board.type==='orbit')resources.push('solar','earth')
 if(board.group==='optics'&&[...board.context,board.type].some(x=>['eye','sky'].includes(x)))resources.push('vision')
 if(board.type==='map')resources.push('atlas')
 const assets=[...new Set(resources)]
 for(const id of assets)(plan.library[id]??={...registry[id],scenes:[]}).scenes.push(l.sceneId)
 const gesture=i===plan.lines.length-1?'Conclusion':/[?？]/.test(l.text)?'Question':/இரண்டு|இருவர்|நான்கு|இரண்டும்|two |four /i.test(l.text)?'Count':/திரும்ப|மேல|கீழ|திசை|முகவரி|காற்று|நீல|பொதி|ஒளி|இழுக்|→|turn|above|below/i.test(l.text)?'Point':'Open palm'
 board.gesture=prev?.gesture===gesture||process.env.TC_EXPERIMENTAL_HANDS!=='1'?'Rest':gesture
 board.count=/நான்கு|four /i.test(l.text)?4:2
 const target=board.type==='bridge'?[board.step%2?880:335,420]:board.type==='web'?[board.step===3?610:906,390]:aims[board.type]||[600,455]
  Object.assign(l,{board,expression:normalizeExpression(raw[i].expression||board.expression),location:'Studio',backgroundId:'Studio',positions:[{actor:l.actor,pose:'Stand'}],props:[],assets,physical:'Explain',action:raw[i].action==='Point'?'Point':'Ask',cameraMovement:'Fixed',handGesture:board.gesture,transition:board.context.length?'Build':'New concept',pointingTarget:[target[0]/1200,target[1]/800],highlightTarget:board.heading,drawingSequence:['heading','underline',board.type,'emphasis']})
 })
}
export function alignBoard(plan){
 for(const l of plan.lines){
 const start=l.start+l.offset+l.startMs/1000,end=l.start+l.offset+l.endMs/1000
 const words=l.text.trim().split(/\s+/),units=words.reduce((a,w)=>a+w.length,0)
 let n=0
 l.words=words.map(word=>{const seg=l.segments[Math.floor(n/units*l.segments.length)];let t=seg?l.start+l.offset+seg.startMs/1000:start+(end-start)*n/units;n+=word.length;return {word,t}})
 l.boardStart=start;l.end=l.start+l.duration;l.boardEnd=end;l.accent=l.words[Math.floor(words.length*.59)].t
 }
}
