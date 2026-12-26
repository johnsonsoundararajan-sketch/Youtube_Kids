import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root=path.dirname(fileURLToPath(import.meta.url))
const bridge=path.join(root,'edge_tts_bridge.py')
const settingsPath=path.join(root,'.tc-private','edge-voices.json')
const supported=new Set([
 'ta-IN-ValluvarNeural','ta-IN-PallaviNeural',
 'en-US-AndrewNeural','en-US-BrianNeural','en-US-GuyNeural','en-IN-PrabhatNeural','en-GB-RyanNeural',
 'en-US-AvaNeural','en-US-EmmaNeural','en-IN-NeerjaNeural','en-GB-SoniaNeural'
])
export const expressions={
 Natural:{rate:-5,pitch:0},Calm:{rate:-10,pitch:0},Curious:{rate:-5,pitch:3},
 Surprise:{rate:0,pitch:5},Excited:{rate:5,pitch:4},Serious:{rate:-10,pitch:-3},
 Explanation:{rate:-8,pitch:0},Conclusion:{rate:-8,pitch:-1}
}
const sampleText={
 Tamil:'செவ்வாய் கிரகத்தில் ஒரு நாள் எவ்வளவு நேரம் தெரியுமா? பூமியை விட கிட்டத்தட்ட நாற்பது நிமிடங்கள் அதிகம். ஆச்சரியமாக இருக்கிறதல்லவா?',
 English:"Did you know that a day on Mars is nearly forty minutes longer than a day on Earth? Isn't that fascinating? Let's find out why."
}
const characterIds={
 '0':'John','1':'Senior Crush','2':'Ram','3':'Siva','4':'Priyanka','5':'Meera','7':'J'
}
let voiceCache

export class EdgeTtsError extends Error{
 constructor(message,status=502){super(message);this.status=status}
}

function pythonCommand(){
 if(process.env.TC_PYTHON)return process.env.TC_PYTHON
 const local=path.join(root,process.platform==='win32'?'.venv\\Scripts\\python.exe':'.venv/bin/python')
 return fs.existsSync(local)?local:(process.platform==='win32'?'python':'python3')
}

function bridgeRequest(payload,timeout=90000){
 return new Promise((resolve,reject)=>{
  const child=spawn(pythonCommand(),[bridge],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']})
  const stdout=[],stderr=[]
  let bytes=0,settled=false
  const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value)}
  const timer=setTimeout(()=>{child.kill();finish(reject,new EdgeTtsError('Edge TTS timed out. Check the connection and retry.'))},timeout)
  child.stdout.on('data',chunk=>{
   bytes+=chunk.length
   if(bytes>12_000_000){child.kill();finish(reject,new EdgeTtsError('Edge TTS returned an unexpectedly large response.'));return}
   stdout.push(chunk)
  })
  child.stderr.on('data',chunk=>stderr.push(chunk))
  child.on('error',error=>finish(reject,new EdgeTtsError('Could not start Edge TTS. Install requirements.txt and retry. '+error.message)))
  child.on('close',code=>{
   if(settled)return
   let data
   try{data=JSON.parse(Buffer.concat(stdout).toString('utf8'))}
   catch{finish(reject,new EdgeTtsError('Edge TTS returned an invalid response. '+Buffer.concat(stderr).toString('utf8').trim()));return}
   if(code!==0||data.error){finish(reject,new EdgeTtsError(data.error||'Edge TTS failed. Check the connection and retry.'));return}
   finish(resolve,data)
  })
  child.stdin.end(JSON.stringify(payload))
 })
}

export async function listVoices(force=false){
 if(!force&&voiceCache&&Date.now()-voiceCache.time<60000)return voiceCache.voices
 const response=await bridgeRequest({action:'voices'})
 const voices=response.voices.filter(voice=>supported.has(voice.id))
 voiceCache={time:Date.now(),voices}
 return voices
}

export async function synthesize({voice,text,rate=-5,pitch=0,volume=0}){
 if(!supported.has(voice))throw new Error('Unsupported voice ID.')
 if(typeof text!=='string'||!text.trim()||text.length>4000)throw new Error('Enter narration text between 1 and 4000 characters.')
 for(const [name,value,min,max] of [['rate',rate,-50,50],['pitch',pitch,-50,50],['volume',volume,-50,50]]){
  if(!Number.isInteger(value)||value<min||value>max)throw new Error(name+' must be an integer from '+min+' to '+max+'.')
 }
 const available=await listVoices()
 if(!available.some(item=>item.id===voice))throw new EdgeTtsError('That voice is not currently available from the provider. Refresh voices and retry.',400)
 const response=await bridgeRequest({action:'synthesize',voice,text,rate,pitch,volume})
 const audio=Buffer.from(response.audio||'','base64')
 if(audio.length<100||!(audio.subarray(0,3).toString()==='ID3'||audio[0]===0xff&&(audio[1]&0xe0)===0xe0))throw new EdgeTtsError('Edge TTS returned a corrupted MP3 file.')
 return audio
}

export function readVoiceSettings(){
 if(!fs.existsSync(settingsPath))return {characters:{}}
 const data=JSON.parse(fs.readFileSync(settingsPath,'utf8'))
 if(!data||typeof data.characters!=='object'||Array.isArray(data.characters))throw new Error('Saved Edge TTS settings are invalid.')
 let changed=false
 for(const [character,languages] of Object.entries(data.characters)){
  if(!languages||typeof languages!=='object'||Array.isArray(languages))throw new Error('Saved Edge TTS settings for '+character+' are invalid.')
  const characterId=Object.entries(characterIds).find(([,name])=>name===character)?.[0]||null
  for(const language of ['Tamil','English']){
   const profile=languages[language]
   if(!profile)continue
   if(profile.provider===undefined){profile.provider='edge-tts';changed=true}
   if(profile.language===undefined){profile.language=language;changed=true}
   if(profile.characterId===undefined){profile.characterId=characterId;changed=true}
   if(profile.expressionEnabled===undefined){profile.expressionEnabled=false;changed=true}
  }
 }
 if(changed)writeVoiceSettings(data)
 return data
}

function writeVoiceSettings(settings){
 fs.mkdirSync(path.dirname(settingsPath),{recursive:true})
 const temporary=settingsPath+'.tmp'
 fs.writeFileSync(temporary,JSON.stringify(settings,null,2))
 fs.renameSync(temporary,settingsPath)
}

export function saveCharacterVoice(input){
 const {character,language,voice,expression='Natural',expressionEnabled=false,rate=-5,pitch=0,volume=0}=input
 if(typeof character!=='string'||! /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u.test(character.trim()))throw new Error('Choose a valid character name.')
 if(!['Tamil','English'].includes(language))throw new Error('Choose Tamil or English.')
 if(!supported.has(voice))throw new Error('Choose a supported voice.')
 if(!Object.prototype.hasOwnProperty.call(expressions,expression))throw new Error('Choose a supported expression.')
 if(typeof expressionEnabled!=='boolean')throw new Error('Expression variation must be enabled or disabled.')
 for(const [name,value,min,max] of [['rate',rate,-50,50],['pitch',pitch,-50,50],['volume',volume,-50,50]]){
  if(!Number.isInteger(value)||value<min||value>max)throw new Error(name+' must be an integer from '+min+' to '+max+'.')
 }
 const settings=readVoiceSettings()
 settings.characters[character]??={}
 const characterId=Object.entries(characterIds).find(([,name])=>name===character)?.[0]||null
 settings.characters[character][language]={provider:'edge-tts',characterId,language,voice,expression,expressionEnabled,rate,pitch,volume}
 writeVoiceSettings(settings)
 return settings
}

export function characterVoice(actor,language){
 const name=characterIds[String(actor)]
 if(!name)return null
 const profile=readVoiceSettings().characters[name]?.[language]
 return profile?{...profile,provider:'edge-tts',language,characterId:profile.characterId??String(actor),expressionEnabled:profile.expressionEnabled===true}:null
}

export function expressionForLine(profile,raw){
 if(!profile.expressionEnabled)return {rate:profile.rate,pitch:profile.pitch,volume:profile.volume}
 const map={Curious:'Curious',Surprised:'Surprise',Excited:'Excited',Friendly:'Natural',Neutral:'Natural',Explaining:'Explanation',Questioning:'Curious',Thoughtful:'Calm',Conclusion:'Conclusion'}
 const target=expressions[map[raw]||profile.expression]||expressions.Natural
 const base=expressions[profile.expression]||expressions.Natural
 return {
  rate:Math.max(-50,Math.min(50,target.rate+profile.rate-base.rate)),
  pitch:Math.max(-50,Math.min(50,target.pitch+profile.pitch-base.pitch)),
  volume:profile.volume
 }
}

export function sampleFor(language){
 return sampleText[language]
}

export function characterOptions(){
 return Object.entries(characterIds).map(([id,name])=>({id,name}))
}
