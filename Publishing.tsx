import React,{useEffect,useState} from 'react'
export async function api(path:string,body:any={}){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok||data.error)throw Error(data.error||'Request failed')
 return data
}
export function Channel({channel,set,report}:any){
 const refresh=()=>api('/studio/status').then(set).catch(e=>{set({status:'Reconnect'});report(e.message)})
 useEffect(()=>{refresh();window.addEventListener('focus',refresh);return()=>window.removeEventListener('focus',refresh)},[])
 const connected=channel.status==='connected'
 async function connect(){
 if(connected){try{await api('/studio/disconnect');await refresh()}catch(e:any){report(e.message)}return}
 const popup=window.open('about:blank','youtube','width=560,height=730')
 try{
 const {link}=await api('/studio/connect')
 if(!popup)throw Error('Allow the sign-in window.')
 popup.opener=null;popup.location.replace(link)
 const timer=setInterval(()=>{if(popup.closed){clearInterval(timer);refresh()}},800)
 }catch(e:any){popup?.close();report(e.message)}
 }
 return <header><strong><i>▶</i> Triple Circuit</strong><div className="row">{connected&&<img width="36" height="36" src={channel.channel.thumbnailUrl}/>}<span>{connected?channel.channel.title+' · Connected':'YouTube · '+(channel.status||'Checking')}</span><button onClick={connect}>{connected?'Disconnect':'Connect YouTube'}</button></div></header>
}
export function Publishing({id,channel,report,education}:any){
 const [m,M]=useState<any>(),[approved,A]=useState(false),[job,J]=useState<any>(),[busy,B]=useState(false)
 const [s,S]=useState<any>({categoryId:education?'27':'23',mode:'now',kids:'',synthetic:'',privacyStatus:'private',date:''})
 async function act(fn:()=>Promise<any>){B(true);report('');try{await fn()}catch(e:any){report(e.message)}finally{B(false)}}
 const field=(key:string,label:string,list:string[][])=><label>{label}<select value={s[key]} onChange={e=>S({...s,[key]:e.target.value,...key==='mode'?{privacyStatus:'private'}:{}})}>{list.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 async function upload(){
 const scheduledAtUtc=s.mode==='schedule'?new Date(s.date+':00+05:30').toISOString():undefined
 if(scheduledAtUtc&&Date.parse(scheduledAtUtc)<=Date.now()+60000)throw Error('Choose a time more than one minute ahead.')
 if(!confirm('Upload “'+m.title+'” to '+channel.channel.title+'? '+(scheduledAtUtc?'Schedule public release at '+s.date+' IST':s.privacyStatus+' now')))return
 let j=await api('/studio/upload',{...s,id,confirm:id,metadata:m,channelId:channel.channel.channelId,kids:s.kids==='yes',synthetic:s.synthetic==='yes',scheduledAtUtc})
 J(j)
 while(j.status==='uploading'){await new Promise(r=>setTimeout(r,1500));j=await api('/studio/progress',{jobId:j.jobId});J(j)}
 }
 if(!m)return <button className="primary" disabled={busy} onClick={()=>act(async()=>M(await api('/studio/approve',{id})))}>{education?'Approve video & generate SEO':'Approve video'}</button>
 return <fieldset disabled={busy||!!job}><h2>05　YouTube packaging</h2>
 <div className="grid">{Object.keys(m).map(k=><label key={k}>{k==='title'?'Recommended upload title':k==='titles'?'Five title ideas':k.replace(/[A-Z]/g,x=>' '+x.toLowerCase())}<textarea rows={k==='titles'?6:k==='description'?7:2} value={m[k]} onChange={e=>{A(false);M({...m,[k]:e.target.value})}}/></label>)}</div>
 <p>The upload uses your title, description and tags. Include chosen hashtags in the description. Thumbnail and pinned comment are suggestions.</p>
 <button disabled={approved} onClick={()=>act(async()=>{await api('/studio/metadata',{id,metadata:m});A(true)})}>{approved?'Metadata approved':'Approve metadata'}</button>
 {approved&&<><h2>06　Publish</h2><p>{channel.channel?.title||'Connect YouTube above'} · {m.title} · {id}.mp4</p>
 <div className="grid">{field('categoryId','Category',[['27','Education'],['23','Comedy'],['24','Entertainment'],['1','Film & Animation'],['22','People & Blogs']])}
 {field('kids','Made for kids?',[['','Choose'],['no','No'],['yes','Yes']])}
 {field('synthetic','Realistic altered or synthetic content?',[['','Choose'],['no','No'],['yes','Yes']])}
 {field('mode','Release',[['now','Publish now'],['schedule','Schedule']])}
 {s.mode==='now'?field('privacyStatus','Visibility',[['private','Private'],['unlisted','Unlisted'],['public','Public']]):<label>Private until public release · Asia/Kolkata<input type="datetime-local" value={s.date} onChange={e=>S({...s,date:e.target.value})}/></label>}</div>
 <p>Project audit restrictions may keep uploads private. Check final visibility in YouTube Studio.</p>
 <button className="primary" disabled={channel.status!=='connected'||!s.kids||!s.synthetic||s.mode==='schedule'&&!s.date} onClick={()=>act(upload)}>Review and confirm upload</button>
 {job&&<><progress value={job.progress} max="100"/>{job.stage} {job.progress}% {job.problem} {job.youtubeUrl&&<a href={job.youtubeUrl}>{job.youtubeVideoId}</a>}</>}</>}
 </fieldset>
}
