import React,{useEffect,useMemo,useState} from 'react'

const samples={
 Tamil:'செவ்வாய் கிரகத்தில் ஒரு நாள் எவ்வளவு நேரம் தெரியுமா? பூமியை விட கிட்டத்தட்ட நாற்பது நிமிடங்கள் அதிகம். ஆச்சரியமாக இருக்கிறதல்லவா?',
 English:"Did you know that a day on Mars is nearly forty minutes longer than a day on Earth? Isn't that fascinating? Let's find out why."
}
const presets:any={
 Natural:{rate:-5,pitch:0},Calm:{rate:-10,pitch:0},Curious:{rate:-5,pitch:3},Surprise:{rate:0,pitch:5},
 Excited:{rate:5,pitch:4},Serious:{rate:-10,pitch:-3},Explanation:{rate:-8,pitch:0},Conclusion:{rate:-8,pitch:-1}
}
const characters=['John','Ram','Siva','Priyanka','Senior Crush','Meera','J']
type Lang='Tamil'|'English'
async function request(path:string,body?:any){
 const response=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined)
 const type=response.headers.get('content-type')||''
 if(!response.ok){
  const data=type.includes('application/json')?await response.json():null
  throw Error(data?.error||'Edge TTS request failed. Retry.')
 }
 return type.includes('application/json')?response.json():response.blob()
}
export function VoiceSettings(){
 const [language,Language]=useState<Lang>('Tamil'),[gender,Gender]=useState('Male')
 const [character,Character]=useState('John'),[custom,Custom]=useState('')
 const [voices,Voices]=useState<any[]>([]),[settings,Settings]=useState<any>({characters:{}})
 const [voice,Voice]=useState(''),[text,Text]=useState(samples.Tamil),[expression,Expression]=useState('Natural')
 const [expressionEnabled,ExpressionEnabled]=useState(false)
 const [rate,Rate]=useState(-5),[pitch,Pitch]=useState(0),[volume,Volume]=useState(0)
 const [audio,Audio]=useState(''),[busy,Busy]=useState(false),[error,ErrorMessage]=useState(''),[loaded,Loaded]=useState(false)
 const filtered=useMemo(()=>voices.filter(v=>v.locale.startsWith(language==='Tamil'?'ta-':'en-')&&v.gender===gender),[voices,language,gender])
 useEffect(()=>{Text(samples[language]);Audio(old=>{if(old)URL.revokeObjectURL(old);return ''})},[language])
 useEffect(()=>{
  const profile=settings.characters?.[character]?.[language]
  if(profile){
   const saved=voices.find(v=>v.id===profile.voice&&v.locale.startsWith(language==='Tamil'?'ta-':'en-'))
   Voice(saved?.id||'');Expression(profile.expression);ExpressionEnabled(profile.expressionEnabled===true);Rate(profile.rate);Pitch(profile.pitch);Volume(profile.volume)
   if(saved)Gender(saved.gender)
  }else{
   Voice('');Expression('Natural');ExpressionEnabled(false);Rate(-5);Pitch(0);Volume(0)
  }
 },[character,language,settings,voices])
 useEffect(()=>{
  const saved=settings.characters?.[character]?.[language]
  if(saved&&(!voice||saved.voice===voice)&&voices.some(v=>v.id===saved.voice))return
  if(!voice||!filtered.some(v=>v.id===voice))Voice(filtered[0]?.id||'')
 },[filtered,voice,settings,character,language,voices])
 async function load(force=false){
  if(loaded&&!force)return
  if(force){Loaded(false);Voices([]);Voice('')}
  Busy(true);ErrorMessage('')
  try{
   const [catalog,saved]=await Promise.all([request('/edge/voices'),request('/edge/settings')])
   if(!catalog.voices.length)throw Error('No recommended Tamil or English voices are currently available.')
   Voices(catalog.voices);Settings(saved);Loaded(true)
  }catch(e:any){ErrorMessage(e.message)}finally{Busy(false)}
 }
 async function generate(){
  ErrorMessage('')
  if(!text.trim()){ErrorMessage('Enter sample text before generating audio.');return}
  if(!voice){ErrorMessage('No voice is available for this language and gender. Refresh voices and retry.');return}
  Busy(true)
  try{
   const blob:any=await request('/edge/sample',{language,voice,text,rate,pitch,volume})
   if(!(blob instanceof Blob)||blob.size<100)throw Error('The provider returned an empty MP3. Retry.')
   const url=URL.createObjectURL(blob)
   Audio(old=>{if(old)URL.revokeObjectURL(old);return url})
  }catch(e:any){ErrorMessage(e.message)}finally{Busy(false)}
 }
 async function setDefault(){
  ErrorMessage('')
  if(!voice){ErrorMessage('Select an available voice first.');return}
  Busy(true)
  try{
   const name=character==='Future character'?(custom.trim()||''):character
   if(!name)throw Error('Enter the future character name.')
   const saved=await request('/edge/default',{character:name,language,voice,expression,expressionEnabled,rate,pitch,volume})
   Settings(saved);Character(name)
  }catch(e:any){ErrorMessage(e.message)}finally{Busy(false)}
 }
 function changeExpression(value:string){
  Expression(value);Rate(presets[value].rate);Pitch(presets[value].pitch)
 }
 return <section className="voice-settings">
  <details onToggle={event=>{if((event.currentTarget as HTMLDetailsElement).open)void load()}}>
   <summary>Voice Settings · Edge TTS preview</summary>
   <p>Preview currently available voices. Existing approved voices stay unchanged until you explicitly set a character default.</p>
   <div className="grid">
    <label>Language<select value={language} onChange={e=>{Language(e.target.value as Lang);Gender('Male');Voice('')}}><option>Tamil</option><option>English</option></select></label>
    <label>Gender<select value={gender} onChange={e=>{const value=e.target.value;Gender(value);Voice(voices.find(v=>v.locale.startsWith(language==='Tamil'?'ta-':'en-')&&v.gender===value)?.id||'')}}><option>Male</option><option>Female</option></select></label>
     <label>Character<select value={character} onChange={e=>Character(e.target.value)}>{Array.from(new Set([...characters,...Object.keys(settings.characters||{})])).map(name=><option key={name}>{name}</option>)}<option>Future character</option></select></label>
    {character==='Future character'&&<label>Future character name<input value={custom} maxLength={40} onChange={e=>Custom(e.target.value)}/></label>}
    <label>Voice<select value={voice} onChange={e=>Voice(e.target.value)} disabled={!filtered.length}><option value="">Select an available voice</option>{filtered.map(v=><option key={v.id} value={v.id}>{v.name} · {v.id}</option>)}</select></label>
    <label>Expression<select value={expression} onChange={e=>changeExpression(e.target.value)}>{Object.keys(presets).map(name=><option key={name}>{name}</option>)}</select></label>
   </div>
   <label><input type="checkbox" checked={expressionEnabled} onChange={e=>ExpressionEnabled(e.target.checked)}/> Apply per-line expression prosody in generated narration</label>
   <label>Sample text<textarea rows={3} value={text} onChange={e=>Text(e.target.value)}/></label>
   <div className="grid voice-sliders">
    <label>Speaking speed: {rate}%<input type="range" min={-20} max={20} step={1} value={rate} onChange={e=>Rate(+e.target.value)}/></label>
    <label>Pitch: {pitch>0?'+':''}{pitch} Hz<input type="range" min={-10} max={10} step={1} value={pitch} onChange={e=>Pitch(+e.target.value)}/></label>
    <label>Volume: {volume>0?'+':''}{volume}%<input type="range" min={-20} max={20} step={1} value={volume} onChange={e=>Volume(+e.target.value)}/></label>
   </div>
   {error&&<p role="alert">{error}</p>}
   {settings.characters?.[character]?.[language]&&<p role="status">Saved default: {settings.characters[character][language].voice} · future {language} renders for {character} use this voice.</p>}
   {!loaded&&<button disabled={busy} onClick={()=>void load()}>{busy?'Checking provider…':'Load available voices'}</button>}
   {loaded&&<div className="row">
    <button disabled={busy||!filtered.length} onClick={()=>void generate()}>{busy?'Generating…':error?'Retry Sample Audio':'Generate Sample Audio'}</button>
    <button disabled={busy||!voice} onClick={()=>void setDefault()}>Set as Default Voice</button>
    <button disabled={busy} onClick={()=>void load(true)}>Refresh available voices</button>
    {audio&&<a href={audio} download={'triple-circuit-'+language.toLowerCase()+'-'+voice+'.mp3'}>Download MP3</a>}
   </div>}
   {audio&&<audio controls preload="metadata" src={audio}/>}
   {loaded&&!filtered.length&&<p role="status">No {gender.toLowerCase()} {language} voices are currently available. Reopen this section to refresh the provider list.</p>}
  </details>
 </section>
}
