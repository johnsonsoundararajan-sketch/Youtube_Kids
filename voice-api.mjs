import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {synth,config} from './neural.mjs'
import spec from './akka.json' with {type:'json'}
const dir='auditions/akka/'
const read=name=>fs.existsSync(dir+name+'.json')?JSON.parse(fs.readFileSync(dir+name+'.json')):null
const save=(key,obj)=>fs.writeFileSync(dir+key+'.json',JSON.stringify(obj,null,2))
const running=new Set()
export async function audition(req,res,json){
 fs.mkdirSync(dir,{recursive:true})
 const list=()=>spec.options.map((_,i)=>read(i))
 const status=()=>json({enabled:!!config(),clips:list(),approved:read('approved')})
 const id=req.url.split('/')[2]
 if(req.method==='GET'){
 if(!id)return status()
 if(!/^[a-f0-9-]{36}$/.test(id)||!fs.existsSync(dir+id+'.wav'))throw Error('Unknown clip')
 res.setHeader('Content-Type','audio/wav')
 return res.end(fs.readFileSync(dir+id+'.wav'))
 }
 if(req.method!=='POST')throw Error('Unsupported request')
 let raw=''
 req.setEncoding('utf8')
 for await(const b of req){raw+=b;if(raw.length>950000)throw Error('Upload one short line.')}
 const {i,pcm,approve}=JSON.parse(raw)
 if(!Number.isInteger(i)||!spec.options[i]||running.has(i))throw Error('Invalid or busy take')
 if(approve){
 const clip=read(i)
 if(!clip||clip.id!==approve)throw Error('Preview this take again.')
 save('approved',clip);return status()
 }
 running.add(i)
 try{
 let wav
 if(typeof pcm==='string'){
 const data=Buffer.from(pcm,'base64')
 if(data.length<4410||data.length>220500||data.length%2)throw Error('Use a recording up to five seconds.')
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16)
 h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(22050,24);h.writeUInt32LE(44100,28)
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40)
 wav=Buffer.concat([h,data])
 }else wav=await synth(1,spec.text,i,1,true)
 const clip={id:randomUUID(),i,text:spec.text,voice:pcm?null:spec.options[i][0],direction:spec.options[i][1],source:pcm?'recording':'Gemini'}
 fs.writeFileSync(dir+clip.id+'.wav',wav)
 save(i,clip);return status()
 }finally{running.delete(i)}
}
