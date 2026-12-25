import {automatic} from './automatic.mjs'
import {jobs,prepare,render,hash} from './production.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dialogue=[
[0,'டேய், அம்மாவுக்கு பிறந்தநாள். பூக்கடைக்கு போகலாமா?'],
[2,'சரி, உன் கார்ல போகலாம். செலவு உன்னோடது!'],
[3,'ஜான், காரை மெதுவா ஓட்டு. பூ வாங்கத்தானே போறோம்?'],
[0,'அதான் முப்பதுல போயிட்டு இருக்கேன் டா!'],
[2,'பூக்கடைக்கு வந்தாச்சு. நடந்து போலாம் வாங்க!'],
[3,'இந்த ரோஜா பூங்கொத்தை எடுத்து பாரு. எவ்வளவு அழகு!'],
[0,'அண்ணா, இதுக்கு எவ்வளவு? ஐநூறா?'],
[2,'டேய், பூவை அங்கேயே வை. அம்மாவுக்கு போட்டோ அனுப்பு!']]
const lines=dialogue.map(([actor,text])=>({actor,text,action:'Auto',expression:'Auto',shot:'Auto'}))
const input={lines,cast:[0,2,3],duration:30,place:'Auto',language:'Tamil',category:'Comedy',engine:'piper'}
function retest(id){
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid job')
 const dir='renders/'+id+'/',parent=JSON.parse(fs.readFileSync(dir+'manifest.json'))
 const takes=lines.map(({actor,text},i)=>{
 const pcm=fs.readFileSync(dir+'voice-'+i+'.pcm'),l=parent.lines[i]
 assert.ok(l.actor===actor&&l.text===text&&l.audioHash===hash(pcm)&&l.voice.startsWith('Piper '))
 return {actor,text,pcm:pcm.toString('base64'),source:l.voice}
 })
 const plan=prepare({...input,takes,lines:lines.map((l,i)=>({...l,expression:parent.lines[i].expression,shot:parent.lines[i].shot}))})
 const j=jobs.get(plan.id)
 takes.forEach((take,i)=>fs.writeFileSync(j.dir+'/voice-'+i+'.pcm',Buffer.from(take.pcm,'base64')))
 render(j).catch(e=>{j.error=e.message})
 return plan
}
const {id}=process.argv[2]?retest(process.argv[2]):automatic(input)
console.log(id)
const j=jobs.get(id)
while(!j.error&&j.progress!==100){await new Promise(r=>setTimeout(r,2500));if(j.stage!==j.last){console.log(j.stage);j.last=j.stage}}
if(j.error)throw Error(j.error)
assert.deepEqual(j.plan.lines.map(l=>l.location),['Street','Street','Car travel','Car travel',...Array(4).fill('Flower shop')])
assert.ok(j.plan.lines[4].walk&&j.plan.lines[5].owner===3)
assert.ok(j.plan.lines.every(l=>l.voice.startsWith('Piper')&&l.generation===id))
console.log('Verified',j.filename)
