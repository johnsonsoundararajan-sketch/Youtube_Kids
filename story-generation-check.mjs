import assert from 'node:assert/strict'
import {applySceneRepairs,chapterSceneCounts,checkClaims,repairAlternatives,repairOpeningQuestion,repairReviewedClaims,repairInvalidBilingualRows,nextStorySource} from './episodes.mjs'
import {buildFactRegistry,validateFactCoverage} from './fact-registry.mjs'

for(const duration of [30,60,90,120,180,300,600]){
 const chapters=Math.max(2,Math.ceil(duration/45))
 const counts=chapterSceneCounts(duration,chapters)
 assert.equal(counts.length,chapters)
 assert.equal(counts.reduce((sum,count)=>sum+count,0),Math.max(8,Math.round(duration/3.75)))
 assert.ok(counts.every(count=>count>0))
}
const usedInterestingFactSources=new Set([
 'https://science.nasa.gov/earth/facts/',
 'https://science.nasa.gov/mars/facts/',
 'https://science.nasa.gov/saturn/facts/',
 'https://science.nasa.gov/mercury/facts/'
])
assert.equal(nextStorySource('Interesting Facts',0,usedInterestingFactSources),null,'exhausted presets should trigger dynamic source discovery, not repeat a prior source')
assert.equal(nextStorySource('Interesting Facts',1,new Set()),'https://science.nasa.gov/mars/facts/')

const opening=['தலைப்பு','Title','சனி ஏன் ஒளிர்கிறது?','Why does Saturn shine?','Saturn reflects sunlight from its clouds and rings.','planets']
const qualified=['தகுதி','Qualification','பெரும்பாலான வளிமண்டலத்தில் வாயுக்கள் இருக்கலாம்.','Most of the atmosphere may contain gases.','Most of the atmosphere may contain gas.','planets']
const possibility=['சாத்தியம்','Possibility','சாதகமான சூழல் இருக்கும் போது பாதை சுமார் 20 அல்லது 30 கிலோமீட்டர் நீளலாம்.','A route may reach about 20 or 30 kilometers when conditions allow.','The route may reach about 20 or 30 kilometers when conditions allow.','measurement']
possibility[8]={sceneId:'scene-003',chapterId:'chapter-01'}
const rows=[opening,qualified,possibility]
assert.equal(checkClaims(rows),undefined)

const incomplete=structuredClone(rows)
incomplete[2][2]='ஒரு பாதை 20 கிலோமீட்டர் வரை நீளலாம்.'
let repairs=0
await repairAlternatives(incomplete,'',async prompt=>{
 repairs++
 assert.match(prompt,/Tamil/)
 return {ta:'சாதகமான சூழல் இருக்கும் போது பாதை சுமார் 20 அல்லது 30 கிலோமீட்டர் வரை நீளலாம்.',en:'must remain unchanged'}
})
assert.equal(repairs,1)
assert.equal(incomplete[2][3],rows[2][3])
assert.match(incomplete[2][2],/அல்லது/)

const alternatives=[structuredClone(opening),['தேர்வு','Choice','நீர் பனிக்கட்டியும் நீராவியும் ஆகலாம்.','Water can be ice and vapor.','Water can be ice or vapor.','cloud']]
let alternativeRepairs=0
await repairAlternatives(alternatives,'',async prompt=>{
 alternativeRepairs++
 assert.match(prompt,/write “or” in English and “அல்லது” in Tamil/)
 return {ta:'நீர் பனிக்கட்டியாகவோ அல்லது நீராவியாகவோ இருக்கலாம்.',en:'Water can be ice or vapor.'}
})
assert.equal(alternativeRepairs,1)
assert.equal(checkClaims(alternatives),undefined)

const missingUncertainty=[structuredClone(opening),['நம்பிக்கை','Possibility','சனி நீரில் மிதக்கும் அளவுக்கு குறைந்த அடர்த்தி கொண்டது.','Saturn could float in water.','The giant gas planet could float in a bathtub.','planets']]
let uncertaintyRepairs=0
await repairAlternatives(missingUncertainty,'',async prompt=>{
 uncertaintyRepairs++
 assert.match(prompt,/uncertainty explicit/)
 assert.match(prompt,/never an empty object/)
 return {ta:'சனி நீரில் மிதக்கக்கூடும்.',en:'Saturn could float in water.'}
})
assert.equal(uncertaintyRepairs,1)
assert.equal(checkClaims(missingUncertainty),undefined)

const synonymClarification=[structuredClone(opening),['சுழற்சி','Rotation','சனி தன் அச்சில் ஒரு முறை சுழல சுமார் 10.7 மணி நேரம் எடுக்கிறது.','Saturn takes 10.7 hours to rotate once.','One day on Saturn takes 10.7 hours to rotate or spin once.','planets']]
assert.equal(checkClaims(synonymClarification),undefined,'synonymous wording is not a logical alternative')

const motionAround=[structuredClone(opening),['சுழற்சி','Rotation','சனி தன் அச்சில் 10.7 மணி நேரத்தில் ஒரு முறை சுழல்கிறது.','Saturn spins once in 10.7 hours.','Saturn takes 10.7 hours to spin around once.','planets']]
assert.equal(checkClaims(motionAround),undefined,'motion around is not a numerical approximation')
const missingApproximation=structuredClone(motionAround)
missingApproximation[1][4]='Saturn takes about 10.7 hours to spin once.'
assert.throws(()=>checkClaims(missingApproximation),/source approximation/)

const missingQuestion=structuredClone(rows)
missingQuestion[0][2]='சனி ஒளிர்கிறது.'
missingQuestion[0][3]='Saturn shines.'
let questionAttempts=0
await repairOpeningQuestion(missingQuestion,async prompt=>{
 questionAttempts++
 assert.match(prompt,/both end with a question mark/)
 return questionAttempts===1
  ?{ta:'சனி ஒளிர்கிறதா',en:'Does Saturn shine?'}
  :{ta:'சனி ஏன் ஒளிர்கிறது?',en:'Why does Saturn shine?'}
})
assert.equal(questionAttempts,2)
assert.match(missingQuestion[0][2],/[?？]$/)
assert.match(missingQuestion[0][3],/[?？]$/)

const registry=buildFactRegistry(rows,'https://science.nasa.gov/saturn/facts/')
assert.ok(registry.facts.some(fact=>fact.qualifications.includes('majority')&&fact.qualifications.includes('uncertainty')))
assert.equal(validateFactCoverage(rows,registry),true)

const revised=[structuredClone(opening),structuredClone(qualified)]
revised[0][8]={sceneId:'chapter-01-scene-01'}
revised[1][8]={sceneId:'chapter-01-scene-02'}
const untouched=revised[1][2]
assert.deepEqual(applySceneRepairs(revised,[{sceneId:'chapter-01-scene-01',ta:'சனி ஏன் ஒளிர்கிறது என்று தெரியுமா?',en:'Why does Saturn shine?'}]),['chapter-01-scene-01'])
assert.equal(revised[1][2],untouched)
assert.throws(()=>applySceneRepairs(revised,[{sceneId:'missing',ta:'தமிழ்',en:'English'}]),/unknown scene/)

const invalidTamil=[structuredClone(opening),['பாடம்','Lesson','à®à®©à®¿','Saturn is a planet.','Saturn is a gas giant.','planets']]
invalidTamil[1][8]={sceneId:'scene-002'}
let invalidTamilRepairs=0
await repairInvalidBilingualRows(invalidTamil,async prompt=>{
 invalidTamilRepairs++
 assert.match(prompt,/Tamil narration/)
 return {rows:[{sceneId:'scene-002',taTitle:'பாடம்',enTitle:'Lesson',ta:'சனி ஒரு கோள்.',en:'Saturn is a planet.'}]}
})
assert.equal(invalidTamilRepairs,1)
assert.equal(invalidTamil[1][2],'சனி ஒரு கோள்.')

const incompleteReview=[structuredClone(opening),structuredClone(qualified)]
incompleteReview[0][8]={sceneId:'scene-001'}
incompleteReview[1][8]={sceneId:'scene-002'}
let claimRepairAttempts=0
await repairReviewedClaims(incompleteReview,'Unsupported claim in scene 2.',async prompt=>{
 claimRepairAttempts++
 if(claimRepairAttempts===1)return {reason:'Please clarify'}
 assert.match(prompt,/omitted the required targeted scene lines/)
 return {lines:[{sceneId:'scene-002',ta:'சனி வளிமண்டலத்தில் வாயுக்கள் உள்ளன.',en:'Saturn has gases in its atmosphere.'}]}
})
assert.equal(claimRepairAttempts,2)
assert.equal(incompleteReview[1][2],'சனி வளிமண்டலத்தில் வாயுக்கள் உள்ளன.')
await assert.rejects(repairReviewedClaims(incompleteReview,'Missing source support.',async()=>({})),/no targeted scene lines after retry/)
console.log('PASS duration chapter plans, paired qualifications, focused Tamil repair, fact registry, and source coverage')
