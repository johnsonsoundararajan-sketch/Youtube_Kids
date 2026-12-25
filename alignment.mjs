// Text-to-IPA only. The synthesizer is never called.
import factory from '@echogarden/espeak-ng-emscripten'
const lib=await factory(),worker=new lib.eSpeakNGWorker(),decoder=new TextDecoder()
const clamp=x=>Math.min(1,Math.max(0,x))
export function phones(text){
 const result=[]
 for(const [word] of text.normalize().matchAll(/[a-zA-Z’']+|[\u0b80-\u0bff]+|[0-9]+/gu)){
 const lang=/[a-z]/i.test(word)?'en':'ta'
 if(worker.set_voice(lang,'')!==0)throw Error('Missing pronunciation dictionary '+lang)
 const ptr=worker.convert_to_phonemes(word,true).ptr
 const ipa=decoder.decode(lib.HEAPU8.subarray(ptr,lib.HEAPU8.indexOf(0,ptr)))
 for(const ph of ipa.replace(/[ˈˌʲ]/g,'').split(/[_\s]+/).filter(Boolean)){
 const key=/^[mpb]/.test(ph)?'MBP':/^[fvʋ]/.test(ph)?'FV':/^[sʃʂçzh]/.test(ph)?'S':
 /^[ɭɳɖɻʈɽ]/.test(ph)?'retroflex':/^[lnɲtdɾɹr]/.test(ph)?'LTDN':/^[kɡgŋ]/.test(ph)?'velar':
 /^[oɔɒ]/.test(ph)?'O':/^[uʉʊw]/.test(ph)?'U':/^[ijɪ]/.test(ph)?'I':/^[ɛeæ]/.test(ph)?'E':'A'
 const vowel=key.length===1&&key!=='S'
 result.push({ph,key,lang,vowel,weight:vowel?(/ː|aɪ|aʊ/.test(ph)?1.95:1.3):.78})
 }
 }
 if(!result.length)throw Error('Enter spoken Tamil or English dialogue.')
 return result
}
// Ordered semi-Markov alignment against short-time energy, low-band ratio,
// zero crossings and voicing. Estimates, not independently annotated phones.
export function align(data,text,laugh=false){
 const frames=[],sr=22050
 for(let j=0;j*sr/100<data.length;j++){
 const mid=Math.floor(j*sr/100),a=Math.max(1,mid-220),b=Math.min(data.length,mid+221)
 let e=0,lp=0,z=0,sm=0,period=0
 for(let i=a;i<b;i++){const x=data[i];e+=x*x;sm+=.15*(x-sm);lp+=sm*sm;if(x*data[i-1]<0)z++}
 for(let lag=65;lag<=290;lag+=7){
 let dot=0,p=0,q=0
 for(let i=a+lag;i<b;i+=3){const x=data[i],y=data[i-lag];dot+=x*y;p+=x*x;q+=y*y}
 period=Math.max(period,dot/Math.sqrt(1+p*q))
 }
 frames.push({r:Math.sqrt(e/(b-a)),low:lp/(e+1),noise:clamp(z/(b-a)*4),period})
 }
 const peak=[...frames].sort((a,b)=>b.r-a.r)[Math.floor(frames.length*.1)].r
 if(peak<40)throw Error('Recording too quiet.')
 const valid=frames.map(f=>f.r>peak*.065&&(f.period>.25||f.noise>.24||f.r>peak*.15))
 const active=valid.map((v,i)=>v||valid.slice(Math.max(0,i-4),i).some(Boolean)&&valid.slice(i+1,i+5).some(Boolean))
 const indices=active.flatMap((v,i)=>v?[i]:[])
 const list=laugh?[{key:'laugh',ph:'laugh',weight:1,vowel:true}]:phones(text)
 const N=indices.length
 if(N<list.length)throw Error('Too little speech for this transcript. Check the recording.')
 const unit=N/list.reduce((s,x)=>s+x.weight,0)
 let prev=Array(N+1).fill(Infinity);prev[0]=0
 const history=[]
 for(const p of list){
 const sums=[0],next=Array(N+1).fill(Infinity),trace=new Int32Array(N+1)
 for(const f of indices.map(i=>frames[i])){
 const v=clamp(f.r/peak),buzz=f.period
 const cost=p.vowel?.78*(1-v)+.48*(1-buzz)+(/^[UO]$/.test(p.key)?.45*(1-f.low):0):
 p.key==='MBP'?v+.45*f.noise:/^(S|FV)$/.test(p.key)?1-f.noise+.27*buzz:Math.abs(v-.35)*.67
 sums.push(sums.at(-1)+cost)
 }
 const target=unit*p.weight
 for(let i=1;i<=N;i++)for(let n=1;n<=Math.min(i,Math.ceil(target*3+3));n++){
 const score=prev[i-n]+sums[i]-sums[i-n]+2.1*((n-target)/target)**2
 if(score<next[i]){next[i]=score;trace[i]=n}
 }
 history.push(trace);prev=next
 }
 let end=N
 const tags=Array(frames.length).fill('rest'),segments=[]
 for(let i=list.length-1;i>=0;i--){
 const start=end-history[i][end]
 if(start===end)throw Error('Could not align speech')
 for(let j=start;j<end;j++)tags[indices[j]]=list[i].key
 segments.unshift({...list[i],startMs:indices[start]*10,endMs:(indices[end-1]+1)*10})
 end=start
 }
 const cues=[]
 for(let n=0;n*735<data.length;n++){
 const i=Math.round((n+.5)*100/30),key=tags[i]||'rest'
 const mix={}
 if(key!=='rest'){
 for(const [d,w] of [[-4,.08],[-2,.19],[0,.46],[2,.2],[4,.07]]){
 const k=tags[i+d]||'rest'
 mix[k]=(mix[k]||0)+w
 }
 }
 const energy=key==='rest'?0:clamp(frames[i].r/peak)
 cues.push({key,mix,energy})
 }
 return {peak,segments,cues,startMs:indices[0]*10,endMs:(indices.at(-1)+1)*10}
}
