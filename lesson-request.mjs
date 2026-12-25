// Only for read-only research and free inference. Never retry a render or publish.
export async function lessonRequest(stage,url,init,ms,read='json'){
 for(let attempt=0;attempt<2;attempt++){
 const signal=AbortSignal.timeout(ms)
 try{
 const r=await fetch(url,{...init,signal})
 if(![502,503,504].includes(r.status)){
 const data=r.ok?await r[read]():await r.json().catch(()=>null)
 return {ok:r.ok,status:r.status,headers:r.headers,json:async()=>data,text:async()=>data}
 }
 await r.body?.cancel()
 }catch(err){
 if(!signal.aborted&&!['AbortError','TimeoutError'].includes(err.name)&&!['ECONNRESET','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET'].includes(err.cause?.code))throw err
 }
 if(attempt===0)await new Promise(resolve=>setTimeout(resolve,750))
 }
 throw Object.assign(new Error(stage+' did not respond after two attempts. Please retry when the service is available.'),{code:'LESSON_TIMEOUT'})
}
