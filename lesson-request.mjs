const RETRY_DELAYS=[5000,15000,30000,60000]

function retryAfterMs(value,now=Date.now()){
 if(!value)return null
 const seconds=Number(value)
 if(Number.isFinite(seconds))return Math.max(0,seconds*1000)
 const date=Date.parse(value)
 return Number.isFinite(date)?Math.max(0,date-now):null
}

function quotaKind(status,body){
 if(status!==429)return null
 const text=typeof body==='string'?body:JSON.stringify(body||{})
 if(/per.?day|daily|day.?limit|quota.?exceeded.*day|free.?tier.*day/i.test(text))return 'daily'
 if(/tokens?.{0,32}(?:per minute|per.?min|minute limit|tpm)|\btpm\b/i.test(text))return 'tokens_per_minute'
 if(/requests?.{0,32}(?:per minute|per.?min|minute limit|rpm)|\brpm\b/i.test(text))return 'requests_per_minute'
 if(/concurren(?:cy|t).{0,32}(?:limit|request|exceed)|too many concurrent/i.test(text))return 'concurrency'
 if(/overload|temporarily unavailable/i.test(text))return 'provider_overload'
 return 'rate'
}

function responseError(status,body,kind){
 const message=body?.error?.message||body?.message||(typeof body==='string'?body:'')
 if(kind==='daily')return 'The free story provider reports its daily quota is exhausted. Saved chapters remain available to resume after the provider quota resets.'
 if(kind==='tokens_per_minute')return 'The free story provider reports a token-per-minute quota limit. Saved chapters remain available; resume after the retry window.'
 if(kind==='requests_per_minute')return 'The free story provider reports a requests-per-minute limit. Saved chapters remain available; resume after the retry window.'
 if(kind==='concurrency')return 'The free story provider reports a concurrent-request limit. Saved chapters remain available; resume after the retry window.'
 if(kind==='provider_overload')return 'The free story provider is temporarily overloaded. Saved chapters remain available; resume after the retry window.'
 if(status===429)return 'The free story provider returned HTTP 429, but did not identify a specific quota in its response. Saved chapters remain available; resume after the retry window.'+(message?' Provider detail: '+String(message).slice(0,200):'')
 if(message)return String(message).slice(0,400)
 return 'HTTP '+status
}

function limiter(limit,minIntervalMs,wait){
 let active=0,lastStart=0
 const queued=[]
 function pump(){
  while(active<limit&&queued.length){
   const item=queued.shift()
   if(item.signal?.aborted){item.reject(Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'}));continue}
   const startAt=Math.max(Date.now(),lastStart+minIntervalMs)
   lastStart=startAt
   active++
   const delay=Math.max(0,startAt-Date.now())
   const scheduled=delay?wait(delay,item.signal):Promise.resolve()
   scheduled.then(()=>{
    if(item.signal?.aborted)throw Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'})
    return item.run()
   }).then(item.resolve,item.reject).finally(()=>{active--;pump()})
  }
 }
 return (run,signal)=>new Promise((resolve,reject)=>{
  queued.push({run,signal,resolve,reject})
  pump()
 })
}

export function createLessonRequestManager({
 fetchImpl=fetch,
 sleep=(ms,signal)=>new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'}))
  const timer=setTimeout(resolve,ms)
  signal?.addEventListener('abort',()=>{clearTimeout(timer);reject(Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'}))},{once:true})
 }),
 random=Math.random,
 retries=4,
 retryDelays=RETRY_DELAYS,
 concurrency=Number(process.env.TC_GEMINI_CONCURRENCY||1),
 minIntervalMs=Number(process.env.TC_GEMINI_MIN_INTERVAL_MS||1100)
}={}){
 const serial=limiter(Math.max(1,Math.floor(concurrency)||1),Math.max(0,minIntervalMs||0),sleep)
 const inflight=new Map()

 async function request(stage,url,init={},ms=45000,read='json',options={}){
  const host=new URL(url).hostname
  const managed=host==='generativelanguage.googleapis.com'
  const signal=options.signal||init.signal
  const dedupeKey=init.method==='POST'&&!signal?host+' '+url+' '+String(init.body||''):''
  if(dedupeKey&&inflight.has(dedupeKey))return inflight.get(dedupeKey)
  const work=(async()=>{
   const max=managed?retries:1
   let last
   for(let attempt=0;attempt<=max;attempt++){
    if(signal?.aborted)throw Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'})
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(Object.assign(new Error(stage+' timed out.'),{code:'LESSON_TIMEOUT'})),ms)
    const abort=()=>controller.abort(Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'}))
    signal?.addEventListener('abort',abort,{once:true})
    try{
     const send=()=>fetchImpl(url,{...init,signal:controller.signal})
     const response=managed?await serial(send,signal):await send()
     const raw=await response.text()
     let body=raw
     if(read!=='text'){try{body=raw?JSON.parse(raw):null}catch{body=null}}
     const kind=quotaKind(response.status,body)
     last={ok:response.ok,status:response.status,headers:response.headers,json:async()=>body,text:async()=>typeof body==='string'?body:JSON.stringify(body??''),attempts:attempt+1,quotaKind:kind,errorText:responseError(response.status,body,kind),retryAfterMs:retryAfterMs(response.headers.get('retry-after'))}
     const retryable=(managed&&response.status===429)||[502,503,504].includes(response.status)
     if(!retryable||attempt===max||kind==='daily')return last
     let delay=retryAfterMs(response.headers.get('retry-after'))
     if(delay===null)delay=response.status===429?(retryDelays[attempt]??retryDelays.at(-1)??60000):750
     const jitter=Math.round(delay*(0.1+random()*0.2))
     options.onRetry?.({attempt:attempt+1,status:response.status,delayMs:delay+jitter,quotaKind:kind})
     await sleep(delay+jitter,signal)
    }catch(error){
     if(error.code==='REQUEST_CANCELLED')throw error
     if(signal?.aborted)throw Object.assign(new Error('Request cancelled.'),{code:'REQUEST_CANCELLED'})
     if(controller.signal.aborted){
      const cause=controller.signal.reason
      if(cause?.code==='LESSON_TIMEOUT'&&attempt===max)throw cause
      if(attempt<max){await sleep(retryDelays[attempt]??retryDelays.at(-1)??60000,signal);continue}
      throw Object.assign(new Error(stage+' did not respond after '+(attempt+1)+' attempts.'),{code:'LESSON_TIMEOUT'})
     }
     if(attempt<max&&managed&&['ECONNRESET','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET'].includes(error.cause?.code)){
      await sleep(retryDelays[attempt]??retryDelays.at(-1)??60000,signal);continue
     }
     throw error
    }finally{
     clearTimeout(timeout)
     signal?.removeEventListener('abort',abort)
    }
   }
   return last
  })()
  if(dedupeKey)inflight.set(dedupeKey,work)
  try{return await work}finally{if(dedupeKey&&inflight.get(dedupeKey)===work)inflight.delete(dedupeKey)}
 }
 return request
}

export function describeProviderFailure(response,stage='Free story generation'){
 const error=Object.assign(new Error(stage+': '+response.errorText),{
  code:response.quotaKind==='daily'?'DAILY_QUOTA':response.status===429?'RATE_LIMITED':'PROVIDER_ERROR',
  status:response.status,
  retryAfterMs:response.retryAfterMs,
  quotaKind:response.quotaKind
 })
 return error
}

export const lessonRequest=createLessonRequestManager()
