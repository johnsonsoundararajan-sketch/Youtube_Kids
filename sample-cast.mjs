import {synth,config} from './neural.mjs'
import fs from 'node:fs'
if(!config())throw Error('No billing-disabled Gemini project configured.')
const names=['John','Senior-Crush','Ram','Siva','Priyanka','Meera']
const texts=['உங்களுக்கு பாய் பிரண்ட் யாரும் இல்லையா?','ஐ ஆம் சிங்கிள்.','மச்சி, புராஜெக்ட் வேலை செய்யுதா?','சூப்பரா செய்யுது!','தினமும் ஆறு மணிக்கு.','இதுக்குப் பேரு பிளானா?']
fs.mkdirSync('auditions',{recursive:true})
for(let i=0;i<6;i++)for(let variant=0;variant<3;variant++){
 const path='auditions/'+names[i]+'-'+('ABC'[variant])+'.wav'
 if(fs.existsSync(path))continue
 fs.writeFileSync(path,await synth(i,texts[i],variant,[0,1,0,1,1,0][i]))
 console.log(path)
 await new Promise(r=>setTimeout(r,12000))
}
