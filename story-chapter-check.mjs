import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import registry from './registry.json' with {type:'json'}

const testRoot=fs.mkdtempSync(path.join(os.tmpdir(),'tc-story-chapters-'))
process.env.TC_STORY_JOB_DIR=path.join(testRoot,'jobs')
const {generateLongStory}=await import('./episodes.mjs?chapter-check='+process.pid)

const article="Saturn is a gas giant with a broad system of rings made from ice, rock and dust. Saturn's upper atmosphere contains cloud bands and storms of different sizes."
const quotes=[
 'Saturn is a gas giant with a broad system of rings made from ice, rock and dust.',
 "Saturn's upper atmosphere contains cloud bands and storms of different sizes."
]
const english=[
 'What surrounds Saturn?','Saturn is a gas giant.','Saturn has a broad ring system.','The rings contain ice.',
 'Rocks occur in the rings.','Dust is ring material.','The rings surround Saturn.','Ice, rock and dust form the rings.',
 'What marks Saturn’s upper atmosphere?','Saturn has cloud bands.','The atmosphere has storms.','Storms differ in size.',
 'Cloud bands cross the upper atmosphere.','Saturn has storms above its clouds.','Cloud bands and storms appear there.','Saturn’s upper atmosphere has both.'
]
const tamil=[
 'சனியைச் சுற்றி என்ன உள்ளது?','சனி ஒரு வாயுக் கோள்.','சனிக்கு விரிந்த வளைய அமைப்பு உள்ளது.','வளையங்களில் பனிக்கட்டி உள்ளது.',
 'வளையங்களில் பாறைகளும் உள்ளன.','தூசியும் வளையப் பொருளில் ஒன்று.','வளையங்கள் சனியைச் சுற்றியுள்ளன.','பனிக்கட்டி, பாறை, தூசி வளையங்களில் உள்ளன.',
 'சனியின் மேல் வளிமண்டலத்தில் என்ன உள்ளது?','சனியில் மேகப் பட்டைகள் உள்ளன.','அங்கு புயல்களும் காணப்படுகின்றன.','புயல்கள் அளவில் வேறுபடுகின்றன.',
 'மேல் வளிமண்டலத்தில் மேகப் பட்டைகள் உள்ளன.','சனியின் மேல் பகுதியில் புயல்கள் உள்ளன.','மேகப் பட்டைகளும் புயல்களும் அங்கு உள்ளன.','சனியின் மேல் வளிமண்டலத்தில் இரண்டும் உள்ளன.'
]
let chapterRequests=0,reviewRequests=0,repairRequests=0
const ask=async prompt=>{
 if(prompt.startsWith('Create a concise educational outline')){
  return {topic:'Saturn',objective:'Explain Saturn',hook:'What surrounds Saturn?',chapters:[
   {title:'Rings',objective:'Explain the rings',factIds:['F001'],targetSeconds:30},
   {title:'Atmosphere',objective:'Explain the atmosphere',factIds:['F002'],targetSeconds:30}
  ],facts:quotes.map((quote,index)=>({id:'F00'+(index+1),meaning:quote,quote,mandatory:true}))}
 }
 if(prompt.startsWith('Write ONLY one chapter')){
  chapterRequests++
  const chapter=JSON.parse(prompt.match(/Chapter: (\{.*?\})\. Shared master outline:/s)[1])
  const chapterIndex=chapter.id==='chapter-01'?0:1
  const offset=chapterIndex*8
  return {scenes:Array.from({length:8},(_,index)=>({
   objective:chapter.objective,taTitle:'சனி விளக்கம்',enTitle:'Saturn lesson',requiredFactIds:chapter.factIds,
   quote:quotes[chapterIndex],ta:chapterIndex===0&&index===1?'à®à®©à®¿':tamil[offset+index],en:english[offset+index],
   taLabels:[],enLabels:[],elements:['planets'],layout:'central',expression:'Explaining'
  }))}
 }
 if(prompt.startsWith('Repair only the invalid bilingual fields')){
  repairRequests++
  const parsed=JSON.parse(prompt.slice(prompt.indexOf('Scenes: ')+8))
  assert.equal(parsed.length,1)
  assert.deepEqual(parsed[0].invalidFields,['Tamil narration'])
  return {rows:[{sceneId:parsed[0].sceneId,taTitle:parsed[0].taTitle,enTitle:parsed[0].enTitle,ta:'சனி ஒரு வாயுக் கோள்.',en:parsed[0].en}]}
 }
 if(prompt.startsWith('Check only this chapter')){reviewRequests++;return {valid:true}}
 throw Error('Unexpected mocked generation stage: '+prompt.slice(0,70))
}
const job={id:'00000000-0000-4000-8000-000000000001',checkpoint:{},retryAttempt:0}
const input={duration:60,category:'Science',topic:'Saturn',cast:[0]}
try{
const first=await generateLongStory(input,[],article,new URL('https://science.nasa.gov/saturn/facts/'),job,ask)
assert.equal(first[3].length,16)
assert.equal(job.completedChapters,2)
assert.equal(job.completedScenes,16)
assert.equal(chapterRequests,2)
assert.equal(repairRequests,1,'malformed Tamil must be repaired in its chapter before final validation')
assert.equal(reviewRequests,2)
assert.equal(first[3][1][2],'சனி ஒரு வாயுக் கோள்.')
assert.ok(first[3].every(row=>Object.hasOwn(registry,row[8].illustration)))
const saved=structuredClone(job.checkpoint.completedChapters)
const second=await generateLongStory(input,[],article,new URL('https://science.nasa.gov/saturn/facts/'),job,ask)
assert.equal(second[3].length,16)
assert.equal(chapterRequests,2,'resuming must not re-request completed chapters')
assert.deepEqual(job.checkpoint.completedChapters,saved)
assert.ok(second[3].every(row=>row[8].factIds.length>0&&row[8].sceneId&&row[8].chapterId&&Object.hasOwn(registry,row[8].illustration)))
console.log('PASS source-backed chapter generation, registered visuals, fact IDs, and no-regeneration resume')
}finally{
 fs.rmSync(testRoot,{recursive:true,force:true})
}
