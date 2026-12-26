import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {listVoices,sampleFor,synthesize} from './edge-tts.mjs'

const voices=await listVoices(true)
if(!voices.length)throw Error('The provider returned no recommended voices.')
const generated=[]
for(const voice of voices){
 const language=voice.locale.startsWith('ta-')?'Tamil':'English'
 const directory=path.join('output','voice-samples',language.toLowerCase())
 fs.mkdirSync(directory,{recursive:true})
 const output=path.join(directory,voice.id+'.mp3')
 const temporary=output+'.tmp'
 const audio=await synthesize({voice:voice.id,text:sampleFor(language),rate:-5,pitch:0,volume:0})
 fs.writeFileSync(temporary,audio)
 try{
  const result=JSON.parse(execFileSync('ffprobe',[
   '-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-show_entries','format=duration','-of','json',temporary
  ],{encoding:'utf8'}))
  if(result.streams?.[0]?.codec_name!=='mp3'||!(Number(result.format?.duration)>0))throw Error('FFprobe did not find playable MP3 audio.')
  fs.renameSync(temporary,output)
  generated.push({language,voice:voice.id,path:output,duration:Number(result.format.duration)})
  console.log(language,voice.id,output,Number(result.format.duration).toFixed(2)+'s')
 }catch(error){
  if(fs.existsSync(temporary))fs.unlinkSync(temporary)
  throw Error('Could not verify sample for '+voice.id+': '+error.message)
 }
}
console.log('Verified '+generated.length+' MP3 samples.')
