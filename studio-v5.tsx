import {actions} from './motion.mjs'
import React,{useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {readTake,profiles} from './voices'
import recorded from './recorded.json'
import {Audition} from './Audition'
const names=['John','Senior Akka','Ram','Siva','Priyanka','Meera','Aari']
const scripts=[
 ['உங்களுக்கு பாய் பிரண்ட் யாரும் இல்லையா?','ஐ ஆம் சிங்கிள்.','அப்போ டபுள் சாக்கு வாங்க வேண்டியதுதான்!'],
 ['மச்சி, புராஜெக்ட் வேலை செய்யுதா?','சூப்பரா செய்யுது!','அப்ப ஏன்டா வீடியோ மட்டும் காட்டுறே?'],
 ['இந்த பஸ் நேரத்துக்கு வருமா?','தினமும் ஆறு மணிக்கு.','இப்ப வந்தது நேத்து ஆறு மணி பஸ்ஸா?']]
const places=['Room','College','Bus stop']
function story(cast:number[],place:number,custom=''){
 const rows=custom.trim().split('\n')
 if(rows.length===1&&place===0&&cast[0]===0&&cast[1]===1)rows.splice(0,1,...recorded)
 return scripts[place].map((s,i)=>({actor:cast[i%2],text:rows.length===3?rows[i].replace(/^[^:]+:/,'').trim():s,shot:i===1?'Close':'Two shot',action:'Auto'}))
}
function Studio(){
 const [cast,C]=useState([0,1]),[place,P]=useState(0),[lines,L]=useState(story(cast,0,recorded.join('\n'))),[input,I]=useState(''),[vertical,V]=useState(false)
 type Take={pcm:string,url:string,actor:number,text:string}
 const [bank,B]=useState<Record<string,Take>>({}),[choices,choose]=useState<Record<string,number>>({})
 const key=(i:number)=>JSON.stringify([i,lines[i].actor,lines[i].text])
 const takes=lines.map((l,i)=>bank[key(i)+(choices[key(i)]||0)])
 async function upload(i:number,f?:File){
 reset();const token=epoch.current,k=key(i),slot=k+(choices[k]||0)
 try{
 if(!f){
 E('Requesting Gemini take…')
 const res=await fetch('/speech',{method:'POST',body:JSON.stringify({actor:lines[i].actor,text:lines[i].text,beat:i,variant:choices[k]||0})})
 if(!res.ok)throw Error((await res.json()).error)
 f=new File([await res.blob()],'gemini.wav',{type:'audio/wav'})
 }
 const take=await readTake(f)
 if(epoch.current!==token){URL.revokeObjectURL(take.url);return}
 if(bank[slot])URL.revokeObjectURL(bank[slot].url)
 E('');B({...bank,[slot]:{...take,actor:lines[i].actor,text:lines[i].text}})
 }catch(e){if(token===epoch.current)E(String(e))}
 }
 const [film,F]=useState(''),[progress,G]=useState(-1),[error,E]=useState(''),epoch=useRef(0),job=useRef('')
 function reset(){
 epoch.current++;if(job.current)fetch('/jobs/'+job.current,{method:'DELETE'}).catch(()=>{})
 job.current='';F('');G(-1);E('')
 }
 async function render(){
 reset();const token=epoch.current;G(0)
 try{
 const {id,error}=await (await fetch('/jobs',{method:'POST',body:JSON.stringify({cast,place:places[place],vertical,lines,takes})})).json()
 if(error)throw Error(error)
 if(token!==epoch.current){await fetch('/jobs/'+id,{method:'DELETE'});return}
 job.current=id
 while(token===epoch.current){
 const status=await(await fetch('/jobs/'+id)).json()
 if(token!==epoch.current)return
 if(status.error||status.id!==id)throw Error(status.error||'Generation mismatch')
 G(status.progress)
 if(status.progress===100){job.current='';F('/film/'+id);return}
 await new Promise(r=>setTimeout(r,450))
 }
 }catch(e){if(token===epoch.current){G(-1);E(String(e))}}
 }
 function generate(){
 reset()
 const n=input.trim().split('\n').length
 if(n!==1&&n!==3)return E('Enter a topic or three lines in A / B / A order.')
 const p=/college|engineering|கல்லூரி/i.test(input)?1:/bus|பஸ்/i.test(input)?2:/room|crush/i.test(input)?0:place
 P(p);L(story(cast,p,input))
 }
 const busy=progress>=0&&progress<100
 const missing=lines.flatMap((l,i)=>takes[i]||(l.text===recorded[i]&&l.actor===i%2)?[]:[i+1])
 return <><header><b>◉ ◉ ◉　 TRIPLE CIRCUIT</b><small>TAMIL COMEDY　 /　 01</small></header>
 <main><section><h1>Build a short</h1><p>Recorded dialogue · 10 seconds · Tamil comedy</p>
 <textarea value={input} onChange={e=>{reset();I(e.target.value)}} placeholder="Room, engineering college, bus stop or three lines of dialogue (A / B / A)"/>
 <div>{cast.map((a,i)=><select key={i} value={a} onChange={e=>{reset();const next=[...cast];next[i]=+e.target.value;C(next);L(story(next,place,input))}}>{names.map((n,k)=><option disabled={cast[1-i]===k} value={k} key={k}>{n}</option>)}</select>)}</div>
 <div><select value={place} onChange={e=>{reset();P(+e.target.value);L(story(cast,+e.target.value))}}>{places.map((n,i)=><option key={n} value={i}>{n}</option>)}</select>
 <select onChange={e=>{reset();V(e.target.value==='9:16')}}><option>16:9</option><option>9:16</option></select>
 <select><option>10 sec</option><option disabled>60 sec</option><option disabled>120 sec</option></select></div>
 <button onClick={generate}>Generate Story</button>
 {place===0&&cast[0]===0&&cast[1]===1&&<button onClick={()=>{reset();I(scripts[0].join('\n'));L(story(cast,0,scripts[0].join('\n')))}}>Use original script · requires matching audio</button>}
 <button onClick={()=>{reset();C([0,1]);P(0);I('');L(story([0,1],0,recorded.join('\n')));choose({})}}>Load recorded variation · John &amp; Senior Akka</button>
 <h2>Storyboard</h2>
 {lines.map((l,i)=>{
 const locked=l.actor===0&&i!==1&&l.text===recorded[i]
 const edit=(change:object)=>{reset();L(lines.map((x,j)=>j===i?{...x,...change}:x))}
 return <article key={i}><div><strong>{[0,3.4,5.7][i]}s　{names[l.actor]}</strong>
 <select value={l.action} onChange={e=>edit({action:e.target.value})}>{actions.map(a=><option key={a}>{a}</option>)}</select>
 <select value={l.shot} onChange={e=>edit({shot:e.target.value})}><option>Two shot</option><option>Close</option></select></div>
 <input value={l.text} onChange={e=>edit({text:e.target.value})}/>
 {locked?<><small>John · Approved recording locked</small><audio controls src={'/take/'+i}/></>:<>
 <small>{profiles[l.actor][1]} · Max {[3.28,2.18,4.18][i]}s</small>
 <div>{['A','B','C'].map((name,n)=><button aria-pressed={(choices[key(i)]||0)===n} key={n} onClick={()=>{reset();choose({...choices,[key(i)]:n})}}>Take {name}{bank[key(i)+n]?' ✓':''}</button>)}</div>
 <input key={key(i)+(choices[key(i)]||0)} type="file" accept="audio/*" aria-label={'Recordings '+(i+1)} onChange={e=>{const f=e.target.files?.[0];if(f)upload(i,f)}}/>
 {takes[i]||l.text===recorded[i]&&l.actor===i%2?<><small>{takes[i]?'Uploaded take':'Reference audio · recorded variation'}</small><audio controls src={takes[i]?.url||'/take/'+i}/></>:<p>Upload this line to preview and render.</p>}
 <button disabled={l.actor===6} onClick={()=>upload(i)}>Preview Gemini take {['A','B','C'][choices[key(i)]||0]}</button>
 </>}
 </article>})}</section>
 <section style={{position:'static'}}><Audition reset={reset}/><h2>Screening room</h2>
 {film?<video key={film} controls src={film}/>:<aside>{busy?'Rendering '+progress+'%':'Ready for a take'}</aside>}
 <progress value={Math.max(progress,0)} max={100}/>
 {missing.length>0&&<p role="status">Missing audio for {missing.length===1?'line':'lines'} {missing.join(', ')}. Upload matching audio in the storyboard, preview a configured Gemini take, or load the recorded variation.</p>}
 <button className="primary" disabled={!busy&&missing.length>0} onClick={busy?reset:render}>{busy?'Cancel':film?'Regenerate Video':'Generate Video'}</button>
 {film&&<a href={film} download={'TripleCircuit-'+film.split('/').pop()+'.mp4'}>Download MP4 ↓</a>}
 <p role="alert">{error}</p></section></main></>
}
if(location.search==='?capture')import('./stage').then(m=>Object.assign(window,{setup:m.setup}))
else createRoot(document.getElementById('root')!).render(<Studio/>)
