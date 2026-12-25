import {lessonRequest} from './lesson-request.mjs'
import {createHash,randomUUID} from 'node:crypto'
import fs from 'node:fs'
import spec from './akka.json' with {type:'json'}
import {parseEnv} from 'node:util'
export const cast=[
 ['Puck','Friendly young man, curious pickup and dry comic timing.'],
 ['Kore','Young woman, gently amused, slightly teasing, matter of fact.'],
 ['Charon','Man, lower register and relaxed pace.'],
 ['Fenrir','Man, quick playful disbelief, understated.'],
 ['Leda','Young woman, bright and direct.'],
 ['Aoede','Woman, soft and composed, quiet irony.']
]
cast[7]=cast[0]
export function config(){
 const env={...process.env,...(fs.existsSync('.env')?parseEnv(fs.readFileSync('.env','utf8')):{})}
 if(env.GEMINI_FREE_ONLY!=='true'||!env.GEMINI_API_KEY?.trim())return null
 return env.GEMINI_API_KEY.trim()
}
export async function synth(actor,text,variant,beat,audition=false,reuse=false,teaching=null,expression='Explaining'){
 const key=config()
 if(!key)throw Error('Gemini is off. Configure a billing-disabled project and retry.')
 if(!Number.isInteger(actor)||!cast[actor]||typeof text!=='string'||!text.trim()||text.length>140||![0,1,2].includes(variant)||![0,1,2].includes(beat))throw Error('Invalid voice request')
 let [voice,profile]=cast[actor]
 let style=['Easy, neutral.','A little smile, more conversational.','Drier, subtle pause before the last word.'][variant]
 let cue=['Ask a close friend a curious question.','Reply immediately as if the answer is obvious.','Deliver a playful unexpected punchline.'][beat]
 if(actor===1){
 const path='auditions/akka/approved.json'
 const chosen=audition?{voice:spec.options[variant][0],direction:spec.options[variant][1]}:fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):null
 if(chosen?.voice){
 voice=chosen.voice;profile='Young adult woman chatting casually with a friend in Tamil Nadu. Gentle natural pitch and breath. No high cartoon delivery or exaggerated sweetness.'
 style=chosen.direction || style
 }
 if(audition){cue='Pause lightly before asking the question with amused curiosity.';beat=2}
 }
 const body={model:'gemini-3.8-flash-tts',input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:profile+' Casual Chennai Tamil, Tamil Nadu English where mixed. Close dry mic. Natural breath and pitch. No announcement tone. '+style+' '+cue+' Speak the complete line naturally without rushing.'}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice}]}}
 if(teaching){
  const exprStyles={
   Neutral:'Calm, balanced, steady educational tone.',
   Curious:'Warmly curious and engaging, inviting the listener to wonder.',
   Surprised:'Mild, pleasant surprise on the key revelation without shouting.',
   Excited:'Warm enthusiasm while staying clear and unhurried.',
   Thoughtful:'Gentle, reflective pacing with a natural breath pause.',
   Friendly:'Warm, approachable, conversational tone like talking to a friend.',
   Explaining:'Clear, steady, patient step-by-step explanation.',
   Questioning:'Natural rising inflection at the end of the question.',
   Conclusion:'Confident, warm, wrapping up the takeaway clearly.'
  }
  const tone=exprStyles[expression]||exprStyles.Explaining
  body.input[0].content[0].annotations[0].style='Speak in '+teaching+' as a calm friendly young adult narrator explaining one idea to a friend. '+tone+' Use clear everyday pronunciation, natural breaths and sentence pauses, and natural word emphasis. No robotic delivery, no announcement tone, no artificial speedups. '+(teaching==='English'?'Neutral clear English at about 120 to 130 words per minute.':'Use natural conversational Tamil at an unhurried pace with accurate scientific terms.')
 }
 const dir='.tc-private/voice-cache'
 const cache=dir+'/'+createHash('sha256').update(JSON.stringify([actor,body])).digest('hex')+'.wav'
 if(reuse&&!audition&&fs.existsSync(cache)){
 const hit=fs.readFileSync(cache)
 if(hit.length>44&&hit.toString('ascii',0,4)==='RIFF'&&hit.toString('ascii',8,12)==='WAVE')return hit
 }
 const res=await lessonRequest('Free voice generation','https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify(body)},75000)
 if(res.status===429){
 const info=(await res.json().catch(()=>null))?.error?.details||[]
 const seconds=Math.ceil(Number(res.headers.get('retry-after'))||parseFloat(info.find(x=>x.retryDelay)?.retryDelay))
 const daily=/perday|daily/i.test(JSON.stringify(info))
 throw Error('Gemini Tamil voices: '+(daily?'daily limit reached. Retry after the daily reset.':seconds>0?'rate limited. Retry in '+seconds+' seconds.':'rate limited. Check Google AI Studio for the reset time, then retry.')+(reuse?' Completed lines are saved locally.':''))
 }
 if(!res.ok)throw Error('Gemini TTS returned '+res.status+'. Check free model access. No fallback used.')
 const data=(await res.json()).steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content).findLast(c=>c.type==='audio')?.data
 const wav=Buffer.from(data||'','base64')
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('Gemini did not return a WAV recording.')
 if(reuse&&!audition){
 fs.mkdirSync(dir,{recursive:true})
 const tmp=cache+'.'+randomUUID()
 fs.writeFileSync(tmp,wav)
 fs.renameSync(tmp,cache)
 }
 return wav
}
