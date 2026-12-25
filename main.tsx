import {usePair,Screening} from './Pair'
import React,{useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {Channel,Publishing,api} from './Publishing'
const names=['John','Senior Akka','Ram','Siva','Priyanka','Meera','Aari','J']
const masters=['John','Senior','Ram','SIva','Priyanka','Meera','Aari','J']
const subjects=['Interesting Facts','Science','Technology','What If?','Custom topic','Custom script']
const initial={vertical:false,duration:30,language:'Tamil',category:subjects[0],place:'Room',cast:[0]}
function Studio(){
 const [theme,Theme]=useState('Warm'),[topic,Topic]=useState(''),[script,Script]=useState('')
 const [repeat,Repeat]=useState(false),[provider,Provider]=useState('piper')
 function explainStory(){
 reset();Ready(false)
 task('Preparing explanation',async n=>{
 const data=await api('/bilingual',{...config,topic,script,repeat})
 if(n===epoch.current){pairing.load(data);Ready(true);Repeat(false)}
 })
 }
 const [config,C]=useState(initial),[lines,L]=useState<any[]>([])
 const [plan,P]=useState<any>(),[film,F]=useState(''),[channel,H]=useState<any>({}),[error,E]=useState(''),[busy,W]=useState(''),[approved,A]=useState(false),[customTime,T]=useState(false)
 const epoch=useRef(0),job=useRef(''),last=useRef(''),video=useRef<HTMLVideoElement>(null)
 const [steps,S]=useState<string[]>([])
 const [,Ready]=useState(false)
 const pairing=usePair(E),{pair}=pairing
 function reset(){
 pairing.clear()
 S([]);epoch.current++;if(location.search)window.history.replaceState(null,"","/")
 if(job.current)fetch('/jobs/'+job.current,{method:'DELETE'}).catch(()=>{})
 job.current='';video.current?.pause();F('');P(null);W('');A(false);E('')
 }
 function change(p:any){Ready(false);
 reset();last.current=''
 const c={...config,...p};C(c)
 if(p.cast)L(lines.map((l,i)=>({...l,actor:c.cast.includes(l.actor)?l.actor:c.cast[i%c.cast.length]})))
 }
 async function task(label:string,fn:(n:number)=>Promise<void>){
 const n=epoch.current;E('');W(label)
 try{await fn(n)}catch(e:any){if(n===epoch.current)E(e.message)}finally{if(n===epoch.current){W('');job.current=''}}
 }
 React.useEffect(()=>{
 const episode=new URLSearchParams(location.search).get('episode')
 if(episode){
 const version=epoch.current
 api('/episode',{id:episode}).then(data=>{
 if(version!==epoch.current)return
 Ready(true);Theme(data.theme||'Warm');Provider(data.engine||'piper');pairing.load(data)
 C({...initial,cast:[data.actor],category:data.category,vertical:data.vertical,place:'Room',duration:data.duration})
 }).catch(err=>E(err.message));return
 }
 const id=new URLSearchParams(location.search).get('review')
 if(!id)return
 const n=epoch.current
 api('/review',{id}).then(({plan,lines})=>{
 if(n!==epoch.current)return
 if(plan.explain){Topic(plan.explain.topic);Theme(plan.explain.theme)}
 const {duration,language,place,category,cast,vertical}=plan
 T(![15,30,45,60,90,120,180,300].includes(duration));C({duration,language,place,category,cast,vertical});L(lines);P(plan);A(true);F(id);last.current=id
 }).catch(e=>E(e.message))
 },[])
 const menu=(label:string,v:string,list:string[],fn:(value:string)=>void)=><label>{label}<select value={v} onChange={e=>fn(e.target.value)}>{list.map(x=><option key={x}>{x}</option>)}</select></label>
 return <><Channel channel={channel} set={H} report={E}/><main>
 <div className="hero"><small>TRIPLE CIRCUIT　 /　 EXPLAINS</small><h1>Teach it on the board</h1><p>One presenter, live diagrams and a narrated explanation.</p></div>
 <fieldset disabled={!!busy||pairing.locked}><section><h2>01　Production</h2>
 <div className="grid">{menu('Format',config.vertical?'YouTube Shorts · 9:16':'YouTube Video · 16:9',['YouTube Video · 16:9','YouTube Shorts · 9:16'],v=>change({vertical:v.includes('Shorts')}))}
 {menu('Duration',customTime?'Custom':config.duration+' seconds',[15,30,45,60,90,120,180,300].map(n=>n+' seconds').concat('Custom'),v=>{T(v==='Custom');change({duration:parseInt(v)||30})})}
 {customTime&&<label>Seconds<input type="number" min={1} max={600} value={config.duration} onChange={e=>change({duration:+e.target.value})}/></label>}
 <label>Languages<strong>Tamil + English</strong></label>
 {menu('Category',config.category,subjects,category=>{Topic('');Script('');change({category,place:'Room'})})}
 {menu('Board',theme,['Warm','Green','Black','Blueprint'],v=>{Theme(v)})}</div>
 <h3>Presenter</h3><div className="cast">{names.map((name,i)=>{if(i===6)return null;
 const on=config.cast.includes(i)
 return <button key={name} aria-pressed={on} disabled={on&&config.cast.length===1} onClick={()=>change({cast:[i]})}><img src={'/rigs/'+i+'/'+masters[i]+'_Char.png'}/>{on?'✓ ':''}{name}</button>
 })}</div></section>
 <section><h2>02　Explanation</h2>
 {config.category==='Custom script'?<label>Narration<textarea rows={6} value={script} placeholder="One idea per line" onChange={e=>{reset();Ready(false);Script(e.target.value)}}/></label>:<label>Topic<input value={topic} placeholder="Choose a topic or let the category guide the lesson" onChange={e=>{reset();Ready(false);Topic(e.target.value)}}/></label>}
 {(topic.trim()||script.trim())&&<label><input type="checkbox" checked={repeat} onChange={e=>Repeat(e.target.checked)}/> Intentionally regenerate this topic</label>}
 <div className="row"><button disabled={pairing.locked||config.category==='Custom script'&&!script.trim()} onClick={explainStory}>Generate Story</button>
 {menu('Narration',provider==='piper'?'Offline · Piper':'Gemini · free tier',['Offline · Piper','Gemini · free tier'],v=>Provider(v.startsWith('Offline')?'piper':'gemini'))}</div>
 <small>{provider==='piper'?'Tamil · ValluvarNeural or HemaLatha　 English · Bryce or LJSpeech':'Character voices require available free quota.'}</small>
 {pair&&<><h3>{pair.topic}</h3><a href={pair.source} target="_blank" rel="noreferrer">Educational source</a>
 {pair.rows.map((r:any,i:number)=><div className="editions reading" key={i}>{[0,1].map(j=><div key={j}><strong>{i+1} · {r[j]}</strong><p lang={j?'en':'ta'}>{pair.variants[j?'English':'Tamil']?.script?.[i]||r[j+2]}</p></div>)}</div>)}
 {!pair.generation&&<button className="primary" disabled={pairing.locked} onClick={()=>pairing.start(provider,theme)}>Generate Video</button>}</>}
 </section></fieldset>
 {pair?.generation?<Screening pair={pair} locked={pairing.locked} channel={channel} report={E} retry={(lang:string,voiceOnly?:boolean)=>pairing.start(provider,theme,lang,voiceOnly)}/>:<>
 <section><h2>03　Production progress</h2>
 <div role="status">{steps.length?steps.map((s,i)=><div key={s}>{i<steps.length-1||film?'✓ ':error?'! ':'… '}{s}</div>):film?'Video ready':'Ready to generate'}</div>
 {approved&&plan&&<details><summary>Scene timing and direction</summary>{plan.lines.map((l:any)=><pre key={l.sceneId}>{JSON.stringify({...l,segments:undefined},null,2)}</pre>)}</details>}</section>
 <section><h2>04　Screening room</h2>{film?<>{plan?.evidence?.status&&<p role="status">{plan.evidence.status}</p>}{plan?.requestedDuration&&<p>Adjusted from {plan.requestedDuration}s to {plan.duration}s to keep the dialogue at its natural speed.</p>}{plan?.pacing&&<p>{plan.duration}s · {Math.round(100*plan.pacing.coverage)}% dialogue · longest pause {plan.pacing.maxSilence.toFixed(2)}s</p>}<video ref={video} key={film} controls src={'/film/'+film}/><div className="row">{plan.lines.map((l:any,i:number)=><button key={i} onClick={()=>{if(video.current){video.current.currentTime=l.start;video.current.play()}}}>▶ Scene {i+1}</button>)}
 <a href={'/film/'+film} download={'triple-circuit-'+film+'.mp4'}>Download MP4</a></div><Publishing key={film} id={film} channel={channel} report={E}/></>:<p>Your verified MP4 will appear here.</p>}</section>
 </>}
 </main>{(busy||error)&&<aside role="alert">{busy||error}<button onClick={busy?reset:()=>E('')}>{busy?'Cancel':'Dismiss'}</button></aside>}</>
}
if(new URLSearchParams(location.search).has('capture'))import('./stage').then(m=>Object.assign(window,{setup:m.setup}))
else createRoot(document.getElementById('root')!).render(<Studio/>)