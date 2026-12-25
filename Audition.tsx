import React,{useEffect,useState} from 'react'
import spec from './akka.json'
import {readTake} from './voices'
export function Audition({reset}:{reset:()=>void}){
 const [data,set]=useState<any>({clips:[]}),[busy,wait]=useState(false),[error,report]=useState(''),[heard,listen]=useState<string[]>([])
 async function request(i?:number,file?:File,approve?:string){
 wait(true);report('')
 try{
 const take=file?await readTake(file):null
 if(take)URL.revokeObjectURL(take.url)
 const res=await fetch('/audition',i===undefined?{}:{method:'POST',body:JSON.stringify({i,pcm:take?.pcm,approve})})
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 if(approve)reset()
 set(result)
 }catch(e){report(String(e))}finally{wait(false)}
 }
 useEffect(()=>{request()},[])
 return <section><h2>Senior Akka · Voice audition</h2><p lang="ta">{spec.text}</p>
 <p>{data.approved?'Approved profile · '+'ABC'[data.approved.i]+' · '+data.approved.source:'Awaiting your approval'}</p>
 {!data.enabled&&<p>Gemini is off. Upload a recording for each option or configure free access and refresh.</p>}
 {spec.options.map(([name,label],i)=>{
 const c=data.clips[i]
 return <article key={i}><strong>{'ABC'[i]} · {label}</strong>
 <button disabled={busy||!data.enabled} onClick={()=>request(i)}>Preview {name}</button>
 <label>Upload take {'ABC'[i]}<input disabled={busy} type="file" accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f)request(i,f)}}/></label>
 {c&&<><small>{c.voice||'User recording'}</small><audio key={c.id} controls src={'/audition/'+c.id} onEnded={()=>listen(prev=>[...prev,c.id])}/>
 <button disabled={busy||!heard.includes(c.id)} onClick={()=>request(i,undefined,c.id)}>Approve and save {'ABC'[i]}</button></>}</article>
 })}
 {busy&&<p>Preparing audio…</p>}{error&&<p>{error}</p>}</section>
}
