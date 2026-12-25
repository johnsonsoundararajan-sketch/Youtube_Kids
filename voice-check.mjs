import {chromium} from 'playwright'
import {audition} from './voice-api.mjs'
import {score} from './performance.mjs'
import fs from 'node:fs'
import {Readable} from 'node:stream'
import assert from 'node:assert/strict'
const base='renders/6343b09a-4a06-4c83-9453-5aa427359b6e/'
const plan=JSON.parse(fs.readFileSync(base+'manifest.json'))
const before=fs.readFileSync(base+'speech.raw')
const script=JSON.parse(fs.readFileSync('recorded.json'))
plan.lines.forEach((line,i)=>line.text=script[i])
const after=score(plan,[])
for(const [a,b] of [[0,3.4],[5.7,8.56]])assert.ok(before.subarray(a*44100,b*44100).equals(after.subarray(a*44100,b*44100)))
console.log('V2 John PCM windows identical')
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:4183/?v=3',{waitUntil:'networkidle'})
 assert.equal(await p.getByText('John · Approved recording locked').count(),2)
 assert.equal(await p.getByText(/Upload take [ABC]/).count(),3)
 await p.screenshot({path:'audition-panel.png'})
 console.log('Audition UI and both locks present')
}finally{await browser.close()}
const cwd=process.cwd()
const test=fs.mkdtempSync('renders/isolated-audition-')
try{
 process.chdir(test)
 async function post(body){
 const req=Object.assign(Readable.from([JSON.stringify(body)]),{method:'POST',url:'/audition'})
 return audition(req,{},o=>o)
 }
 for(let i=0;i<3;i++){
 const result=await post({i,pcm:Buffer.alloc(22050).toString('base64')})
 assert.equal(result.approved,null)
 const clip=result.clips[i]
 assert.equal(fs.readFileSync('auditions/akka/'+clip.id+'.wav').toString('ascii',0,4),'RIFF')
 }
 console.log('Three isolated upload slots passed without selecting a profile')
}finally{process.chdir(cwd)}
