import assert from 'node:assert/strict'
import {expressionForLine} from './edge-tts.mjs'
import {automaticDuration,schedule} from './pacing.mjs'

const fixed={provider:'edge-tts',voice:'en-US-BrianNeural',rate:0,pitch:1,volume:0,expression:'Natural',expressionEnabled:false}
assert.deepEqual(expressionForLine(fixed,'Curious'),{rate:0,pitch:1,volume:0})
assert.deepEqual(expressionForLine({...fixed,rate:-5,pitch:0,expressionEnabled:true},'Curious'),{rate:-5,pitch:3,volume:0})

const duration=3.6,sample=Buffer.alloc(Math.round(duration*44100))
for(let i=0;i<sample.length/2;i++)sample.writeInt16LE(Math.round(10000*Math.sin(2*Math.PI*220*i/22050)),i*2)
const lines=Array.from({length:8},(_,i)=>({actor:0,text:'Measured line '+i,action:'Stand',shot:'Two shot'}))
const takes=lines.map(line=>({actor:line.actor,text:line.text,pcm:sample.toString('base64')}))
const selected=automaticDuration(lines,takes,30)
assert.ok(Number.isInteger(selected)&&selected>0,'measured speech should yield a renderable duration')
const plan={duration:selected,lines:lines.map(line=>({...line}))}
schedule(plan,takes)
assert.equal(plan.lines.reduce((sum,line)=>sum+line.frames,0),selected*30)
assert.ok(plan.pacing.coverage>=.75&&plan.pacing.coverage<=.90)
console.log('PASS saved base prosody, optional expressions, and measured scene duration')
