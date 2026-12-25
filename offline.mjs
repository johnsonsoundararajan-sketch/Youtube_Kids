import {execFile} from 'node:child_process'
export const localName=(actor,lang='Tamil')=>[1,4,5].includes(actor)?lang==='English'?'ljspeech':'HemaLatha':lang==='English'?'bryce':'ValluvarNeural'
export function offline(actor,text,lang='Tamil',expression='Explaining'){
 return new Promise((resolve,reject)=>{
 const child=execFile('.tc-private/piper/env/Scripts/python.exe',['offline.py',localName(actor,lang),expression],{encoding:'buffer',maxBuffer:8000000,windowsHide:true,timeout:60000},(err,wav)=>{
 if(err||wav.length<1000||wav.toString('ascii',0,4)!=='RIFF')return reject(Error('Offline voice unavailable. Check the local Piper installation and voice files.'))
 resolve(wav)
 })
 child.stdin.on('error',()=>{})
 child.stdin.end(text,'utf8')
 })
}
