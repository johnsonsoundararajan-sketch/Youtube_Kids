import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {localName} from './offline.mjs'
const dir='.tc-private/line-cache/'
const key=(id,text,lang,expr='Explaining')=>dir+createHash('sha256').update(JSON.stringify([localName(id,lang),id,text,expr,'Piper-1.9.2-v2'])).digest('hex')+'.pcm'
export function readVoice(id,text,lang,expr='Explaining'){const f=key(id,text,lang,expr);return fs.existsSync(f)?fs.readFileSync(f):null}
export async function cacheVoices(lines,progress=()=>{},lang="Tamil"){
 fs.mkdirSync(dir,{recursive:true})
 let done=0
 for(const voice of new Set(lines.map(l=>localName(l.actor,lang)))){
 const pending=lines.filter(l=>l.text.length<=138&&localName(l.actor,lang)===voice&&!fs.existsSync(key(l.actor,l.text,lang,l.expression||'Explaining')))
 if(!pending.length)continue
 const child=spawn('.tc-private/piper/env/Scripts/python.exe',['offline.py',voice,'--batch'],{windowsHide:true,stdio:['pipe','pipe','inherit']})
 const wait=once(child,'close')
 child.stdin.on('error',()=>{})
 child.stdin.end(JSON.stringify(pending.map(l=>({text:l.text,expression:l.expression||'Explaining'}))))
 let n=0
 try{
 for await(const data of createInterface({input:child.stdout})){
 const wave=Buffer.from(data,'base64'),l=pending[n++]
 if(wave.toString('ascii',0,4)!=='RIFF'||wave.toString('ascii',36,40)!=='data'||wave.readUInt32LE(24)!==22050||wave.readUInt16LE(22)!==1||wave.readUInt16LE(34)!==16||wave.length<4000)throw Error('Invalid Piper audio')
 fs.writeFileSync(key(l.actor,l.text,lang,l.expression||'Explaining'),wave.subarray(44))
 progress(++done)
 }
 if((await wait)[0]||n!==pending.length)throw Error('Local Tamil synthesis failed')
 }finally{child.kill()}
 }
}
if(process.argv[1]?.endsWith('local-batch.mjs')){
const stories=fs.readFileSync('episode-ta.txt','utf8').trim().split('---').map(s=>s.trim().split(/\r?\n/).map(x=>({actor:+x[0],text:x.slice(2)})))
for(const lines of stories){
 await cacheVoices(lines,n=>{if(n%8===0)console.log(n)})
 const {measure}=await import('./pacing.mjs');const m=measure(lines,lines.map(l=>({pcm:readVoice(l.actor,l.text)})),lines.length>10?120:30);console.log(m.spoken,m.min/30,m.max/30,m.fit);console.log(lines.map(l=>+(readVoice(l.actor,l.text).length/44100).toFixed(2)),lines.reduce((n,l)=>n+readVoice(l.actor,l.text).length/44100,0))
}
}