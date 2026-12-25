import {config} from './neural.mjs'
import {cast as voices} from './neural.mjs'
import {normalizeBeats,buildLanguageDirective,clampNum,clampStr} from './story-rules.mjs'
export const names=['John','Senior Akka','Ram','Siva','Priyanka','Meera','Aari','J']
// Adapted from yt-script/hookscore.py. Local writing heuristic, never a view prediction.
export function hook(text){
 const words=text.trim().split(/\s+/)
 const scores=[/\d|₹|பணம்|bus|phone|boss|காசு|பஸ்|போன்/i.test(text)?95:55,/you|நீ|உன|உங்/i.test(text)?95:60,/!|why|lost|late|எப்படி|ஏன்|இல்ல|லேட்/i.test(text)?90:50,/\?|என்ன|எப்படி|why|how/i.test(text)?95:55,words.length<=11?100:50]
 return Math.round(.6*scores.reduce((a,b)=>a+b)/5+.4*Math.min(...scores))
}
export async function ideas({cast,duration,language,category,concept,previous=[],vertical}){
 const key=config()
 if(!key)throw Error('Free Gemini is off. Configure a billing-disabled Gemini project or use Custom story.')
 const seconds=clampNum(duration,1,600,10)
 const count=Math.max(3,Math.round(seconds/3.6))
 const prompt=[buildLanguageDirective(language),
 'Create exactly three distinct original comedy scripts. Return JSON {"stories":[{"title":"...","beats":{"hook":"","setup":"","twist":"","punchline":""},"lines":[{"actor":0,"text":"...","expression":"curious"}]}]}. Read the entire story and include direction in every line as {"location":"Street","phase":"discuss","vehicle":null}. Use phase discuss for future destinations, travel only during travel, arrive on arrival, inside for present settings and handle for physical use of a prop. Use English place names and vehicle Car, Bike, Bus, Train or null. Use actual numeric actor IDs from the cast. No narration, puzzles or lessons. Never write visual generation prompts.',
 'Use an escalating shortcut, an overconfident bluff and a misunderstanding, one per story. Let the final word turn the joke. Keep the same place and visible props. For longer scenes develop motivation, escalation, a callback and a reaction.',
 'Each story opens immediately inside a specific relatable problem. Give each a different conflict, escalating misunderstanding and surprising logical payoff. Avoid spoilers in titles. Check dialogue against character intent and continuity. No duplicate beats, no forced explanation. For solo use self-talk.',
 'Use about '+count+' short lines for '+seconds+' seconds. Target about '+Math.round(seconds*1.95)+' spoken words total, with 75 to 90 percent dialogue coverage. For long episodes plan hook, setup, development, conflict, twist and payoff, with new dialogue at every beat. '+(vertical?'Shorts: first line hooks within two seconds, end on the reaction.':'Use a clear setup and payoff.'),
 JSON.stringify({category,concept:clampStr(concept,1800),cast:cast.map(id=>({id,name:names[id],voice:voices[id]?.[1]})),avoid:previous.slice(-12)})].join('\n')
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:1}}),signal:AbortSignal.timeout(90000)})
 if(!r.ok)throw Error('Free story service returned '+r.status+'. Check model access or quota. No paid fallback.')
 const result=JSON.parse((await r.json()).candidates[0].content.parts.at(-1).text).stories
 const seen=new Set(previous),scripts=new Set()
 if(result?.length!==3)throw Error('Expected three scripts. Regenerate.')
 return result.map(s=>{
 if(!s.title||seen.has(s.title)||!s.lines?.length||s.lines.some(l=>!cast.includes(l.actor)||!l.text?.trim()||l.text.length>140))throw Error('Incomplete or repeated script. Regenerate.')
 const key=s.lines.map(l=>l.text.trim().toLowerCase()).join(' ')
 if(scripts.has(key))throw Error('Duplicate script. Regenerate.')
 scripts.add(key)
 seen.add(s.title)
 return {title:s.title,beats:normalizeBeats(s.beats),score:hook(s.lines[0].text),lines:s.lines.map(l=>({actor:l.actor,text:l.text,direction:l.direction,expression:clampStr(l.expression,30,'neutral')}))}
 }).sort((a,b)=>b.score-a.score)
}
export function packageVideo(plan){
 const {cast,language,lines,vertical,category,duration}=plan
 const ta=language==='Tamil',who=cast.map(i=>names[i]).join(' & ')
 if(plan.explain){
 const subject=lines[0].board.heading,title=subject+' | Triple Circuit Explains',tags=[subject,...lines.slice(1,4).map(l=>l.board.heading),...(ta?['தமிழில் விளக்கம்','எளிய அறிவியல்','தமிழ் கல்வி']:['how it works',category+' explained','visual learning']),'Triple Circuit Explains'],hashtags='#TripleCircuit #'+language+'Learning '+(vertical?'#Shorts':'#Whiteboard')
 const description=[lines[0].text,...lines.slice(1).map(l=>l.board.heading),lines.at(-1).text,plan.explain.source||'',hashtags].join('\n')
 return {title,titles:[title,lines[0].text.slice(0,95),who+' · '+subject].join('\n'),description,tags:tags.join(', '),keywords:tags.join(', '),hashtags,thumbnail:who+' at the board',thumbnailText:subject,searchQueries:tags.join('\n'),pinnedComment:ta?'அடுத்து என்ன தலைப்பைப் பார்க்கலாம்?':'What should we explain next?'}
 }
 const quote=lines[0].text.replace(/[<>]/g,'').slice(0,54)
 const subject=lines.map(l=>l.text).join(' ')
 const relationship=/ஃபிரண்ட்|சிங்கிள்|boyfriend|single/i.test(subject)&&category==='Relationship comedy'
 const term=category==='Custom story'?'Comedy':category
 const topic=ta?'தமிழ் காமெடி':'Animated comedy'
 const pair=who.slice(0,38)
 const titles=relationship&&ta?['சிங்கிள்னு சொன்னதும் ஜான் கேட்டது என்ன?', 'ஜான், இதெல்லாம் ஒரு கேள்வியா? | தமிழ் காமெடி','சீனியர் அக்காவிடம் ஜானுக்கு ஒரே ஒரு சந்தேகம்','சிங்கிளா? ஜானோட கணக்கு வேற!','ஜானின் காதல் கணக்கு | Triple Circuit']:[quote+' | '+pair, pair+(ta?' இப்படிக் கேட்டா?':' said what?'),quote+' • '+topic, (ta?'இந்தக் கேள்விக்கு என்ன பதில்? ':'How would you answer? ')+pair, pair+' | '+term+' • '+topic].map(t=>t.slice(0,100))
 const ask=ta?'நீங்க என்ன பதில் சொல்லியிருப்பீங்க?':'How would you have answered?'
 const tags=[...(relationship?['Single comedy','Tamil relationship comedy']:[]),language+' comedy',term,who,'Triple Circuit',vertical?'Comedy Shorts':'Animated comedy']
 const chapters=[]
 if(!vertical&&duration>=30)for(const l of lines){
 if(duration-l.start<10||chapters.length&&l.start-chapters.at(-1).start<10)continue
 chapters.push(l)
 }
 const times=chapters.length>=3?chapters.map(l=>String(Math.floor(l.start/60)).padStart(2,'0')+':'+String(Math.floor(l.start%60)).padStart(2,'0')+' '+names[l.actor]+' — '+l.text.slice(0,30)).join('\n'):''
 const hashtags='#TripleCircuit #'+language+'Comedy '+(vertical?'#Shorts':'#AnimatedComedy')
 return {title:titles[0],titles:titles.join('\n'),description:[quote,who+' • '+topic+' • '+term,ask,times,hashtags,lines.some(l=>l.assets?.length||l.props?.length)?'Vector assets adapted from SVG Repo · https://www.svgrepo.com/':''].filter(Boolean).join('\n\n'),keywords:tags.slice(0,3).join(', '),tags:tags.join(', '),hashtags,thumbnail:ta?names[lines.at(-1).actor]+' முகபாவத்தை நெருக்கமாகக் காட்டவும்':'Close-up of '+names[lines.at(-1).actor]+' at the payoff',thumbnailText:ta?(relationship?'கணக்கு சரியா?':'என்ன சொன்னே?'):'Wait, what?',searchQueries:[language+' '+term,who+' comedy',quote].join('\n'),pinnedComment:ask}
}
