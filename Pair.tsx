import React,{useState,useRef,useEffect} from 'react'
import {api,Publishing} from './Publishing'
const langs=['Tamil','English']
function Result({lang,v,channel,report,retry,locked,topic}:any){
 const [verified,show]=useState(false),[problem,fail]=useState(''),[manifest,Manifest]=useState<any>()
 useEffect(()=>{
 if(v.state!=='ready')return
 let live=true
 api('/review',{id:v.id}).then(({plan})=>{
 if(plan.language!==lang||plan.id!==v.id||plan.explain.episode!==topic)throw Error('Output identity mismatch')
 if(live){Manifest(plan);show(true)}
 }).catch(err=>{if(live)fail(err.message)})
 return ()=>{live=false}
 },[v.state,v.id])
 const url='/film/'+v.id
 const voice=manifest?.voiceSettings?.provider==='edge-tts'?manifest.voiceSettings.voice:v.voice||lang
 const scenes=manifest?.lines?.map((line:any,i:number)=>({scene:i+1,text:line.text,elements:line.board?.elements?.map((element:any)=>typeof element==='string'?element:element.id)||[line.board?.image||line.board?.type||'no diagram ID']}))||v.selectedElements||[]
 return <div className="edition" data-language={lang}>
 <h3>{lang} Version</h3>
 <p role="status">{problem||v.error|| (verified?v.duration+' seconds'+(v.requestedDuration&&v.duration!==v.requestedDuration?' (selected '+v.requestedDuration+'s)':'')+' · '+(v.voice||lang):v.stage||v.state)}</p>
 {v.state==='running'&&<progress max={100} value={Math.max(0,v.progress||0)}/>}
 <details><summary>Generation details</summary>
 <p>Voice: {voice} · provider {manifest?.voiceSettings?.provider||v.voiceSettings?.provider||'existing configured engine'} · character {manifest?.voiceSettings?.characterId||v.voiceSettings?.characterId||'—'} · base rate {manifest?.voiceSettings?.rate??v.voiceSettings?.rate??'engine default'}% · pitch {manifest?.voiceSettings?.pitch??v.voiceSettings?.pitch??'engine default'} Hz · expression variation {manifest?.voiceSettings?.expressionEnabled||v.voiceSettings?.expressionEnabled?'enabled':'disabled'}.</p>
 <p>Audio: {manifest?.audioHash?'generated and verified':v.audioStatus||'pending'} · video: {verified?'export verified':v.stage|| (v.state==='failed'?'not exported':'pending')} · requested scenes {scenes.length}.</p>
 <ol>{scenes.map((scene:any,i:number)=><li key={i}>{scene.text?scene.text+' — ':''}{scene.elements.join(', ')}</li>)}</ol>
 {verified?<p>Missing or failed export elements: none.</p>:v.state==='failed'&&<p>Selected elements: export incomplete. Error: {v.error}</p>}
 </details>
 {verified&&<><video key={v.id} controls playsInline preload="metadata" src={url}/>
 <div className="row"><a href={url} download={'triple-circuit-'+topic+'-'+(lang==='Tamil'?'ta':'en')+'.mp4'}>Download MP4</a>
 <button disabled={locked} onClick={()=>retry(lang,true)}>Regenerate {lang} voice + video</button>
 <button disabled={locked} onClick={()=>retry(lang,false)}>Re-render {lang} video</button></div>
 <Publishing education id={v.id} channel={channel} report={report}/></>}
 {(problem||v.state==='failed')&&<button disabled={locked} onClick={()=>retry(lang)}>Retry {lang}</button>}
 </div>
}
export function usePair(report:any){
 const [pair,set]=useState<any>(),[working,setWorking]=useState(false),epoch=useRef(0),lock=useRef(false)
 function clear(){epoch.current++;set(undefined);lock.current=false;setWorking(false)}
 function load(e:any){clear();set(e)}
 const active=pair&&Object.values(pair.variants).some((v:any)=>['running','queued'].includes(v.state))
 useEffect(()=>{
 if(!active)return
 let live=true,timer:any
 async function poll(){
 try{const e=await api('/episode',{id:pair.id});if(live)set(e)}
 catch(err:any){if(live)report(err.message)}
 finally{if(live)timer=setTimeout(poll,1800)}
 }
 timer=setTimeout(poll,900)
 return ()=>{live=false;clearTimeout(timer)}
 },[pair?.id,active])
 async function start(engine:string,theme:string,language?:string,voiceOnly=false){
 if(!pair||active||lock.current)return
 lock.current=true;setWorking(true);const n=epoch.current
 try{
 const data=await api('/episode',{id:pair.id,request:crypto.randomUUID(),engine,theme,language,voiceOnly})
 if(n===epoch.current){set(data);window.history.replaceState(null,'','/?episode='+data.id)}
 }catch(err:any){if(n===epoch.current)report(err.message)}
 finally{if(n===epoch.current){lock.current=false;setWorking(false)}}
 }
 return {pair,clear,load,start,locked:working||active}
}
export function Screening({pair,locked,retry,channel,report}:any){
 return <section><h2>04　Screening room</h2><div className="editions">{langs.map(lang=>{
 const v=pair.variants[lang]
 return v&&<Result key={v.id} {...{channel,report,retry,lang,v,locked,topic:pair.id}}/>
 })}</div></section>
}
