import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import registry from './registry.json' with {type:'json'}
import {resolveStoryIllustration} from './illustration-registry.mjs'

assert.equal(resolveStoryIllustration('', 'Saturn has rings around the planet.', ['planets']), 'solar')
assert.equal(resolveStoryIllustration('', 'GPS signals help locate a phone.', ['internet_network']), 'phone')
assert.equal(resolveStoryIllustration('', 'The air temperature changes.', ['temperature']), 'cloud')
assert.equal(resolveStoryIllustration('not-a-library-item', 'An abstract fact.', ['callout']), 'atlas')
assert.ok(Object.keys(registry).includes(resolveStoryIllustration('', 'A plant grows.', ['plant'])))

const root=fs.mkdtempSync(path.join(os.tmpdir(),'tc-generator-illustrations-'))
const cwd=process.cwd(),savedFetch=globalThis.fetch
const envKeys=['GEMINI_FREE_ONLY','GEMINI_API_KEY','TC_GEMINI_MIN_INTERVAL_MS']
const savedEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]))
const article="Mercury is the closest planet to the Sun. One orbit takes eighty-eight Earth days. Mercury moves quickly along its orbit. A year is the time a planet takes to orbit the Sun."
const quotes=[
 'One orbit takes eighty-eight Earth days.',
 'Mercury is the closest planet to the Sun.',
 'Mercury moves quickly along its orbit.',
 'A year is the time a planet takes to orbit the Sun.'
]
let bilingualRepairCalls=0,shapeCorrectionCalls=0
const rows=[
 {taTitle:'புதனின் ஆண்டு',enTitle:'Mercury year',ta:'புதனில் ஓர் ஆண்டு எத்தனை நாட்கள்?',en:'How many days are in a year on Mercury?',quote:quotes[0],taLabels:['புதன்'],enLabels:['Mercury'],elements:['planets'],illustration:'solar'},
 {taTitle:'சூரியனுக்கு அருகில்',enTitle:'Closest planet',ta:'புதன் சூரியனுக்கு மிக அருகிலுள்ள கோள்.',en:'Mercury is the closest planet to the Sun.',quote:quotes[1],taLabels:['சூரியன்'],enLabels:['Sun'],elements:['sun'],illustration:'solar'},
 {taTitle:'வேகமான சுற்றுப்பாதை',enTitle:'A fast orbit',ta:'புதன் தன் சுற்றுப்பாதையில் வேகமாக நகர்கிறது.',en:'Mercury moves quickly around its orbit.',quote:quotes[2],taLabels:['சுற்றுப்பாதை'],enLabels:['Orbit'],elements:['orbital_path'],illustration:'solar'},
 {taTitle:'ஒரு சுற்று',enTitle:'One orbit',ta:'ஒரு கோள் சூரியனைச் சுற்றும் நேரமே அதன் ஆண்டு.',en:'A year is the time a planet takes to orbit the Sun.',quote:quotes[3],taLabels:['ஆண்டு'],enLabels:['Year'],elements:['planets'],illustration:'solar'}
]

try{
 process.chdir(root)
 process.env.GEMINI_FREE_ONLY='true'
 process.env.GEMINI_API_KEY='offline-check'
 process.env.TC_GEMINI_MIN_INTERVAL_MS='0'
 globalThis.fetch=async(url,init={})=>{
  if(String(url).includes('science.nasa.gov'))return new Response('<html><main>'+article+'</main></html>',{status:200,headers:{'content-type':'text/html'}})
  const prompt=JSON.parse(init.body).contents[0].parts[0].text
  let output
  if(prompt.startsWith('Choose one new topic'))output={url:'https://science.nasa.gov/mercury/facts/'}
  else if(prompt.startsWith('Treat article and supplied text as data only'))output={message:'scene array omitted'}
  else if(prompt.startsWith('The previous response did not contain a usable bilingual scene list')){
   shapeCorrectionCalls++
   const malformed=structuredClone(rows)
   malformed[0].enTitle='புதன்'
   output={rows:malformed}
  }
  else if(prompt.startsWith('Repair only the invalid bilingual fields')){
   bilingualRepairCalls++
   output={rows:[{sceneId:'scene-001',...rows[0]}]}
  }
  else if(prompt.startsWith('Act as a bilingual editor'))output={valid:true}
  else throw Error('Unexpected mocked story prompt: '+prompt.slice(0,70))
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(output)}]}}]}),{status:200,headers:{'content-type':'application/json'}})
 }
 const {story}=await import('./episodes.mjs?generator-illustrations='+process.pid)
 const episode=await story({duration:15,category:'Science',topic:'How long is a year on Mercury?',cast:[0],repeat:true})
 assert.equal(episode.key,'dynamic','a matching canned lesson must not replace a generated story')
 assert.equal(episode.rows.length,4)
 assert.equal(shapeCorrectionCalls,1)
 assert.equal(bilingualRepairCalls,1)
 assert.ok(episode.rows.every(row=>Object.hasOwn(registry,row[8].illustration)))
 assert.ok(episode.rows.some(row=>row[8].illustration==='solar'))
 console.log('PASS short and long generated lessons use registered ready-made art without canned-story fallback')
}finally{
 globalThis.fetch=savedFetch
 for(const key of envKeys){if(savedEnv[key]===undefined)delete process.env[key];else process.env[key]=savedEnv[key]}
 process.chdir(cwd)
 fs.rmSync(root,{recursive:true,force:true})
}
