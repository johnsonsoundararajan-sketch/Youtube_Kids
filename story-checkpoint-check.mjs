import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const root=fs.mkdtempSync(path.join(os.tmpdir(),'tc-story-checkpoint-'))
const store=path.join(root,'jobs')
process.env.TC_STORY_JOB_DIR=store
try{
 const first=await import('./episodes.mjs?checkpoint-test=first')
 const job=first.startStoryGeneration({duration:30,cast:[],category:'Science'})
 for(let i=0;i<30&&job.status!=='paused';i++)await new Promise(resolve=>setTimeout(resolve,10))
 const persisted=first.getStoryGeneration(job.id)
 assert.equal(persisted.status,'paused')
 assert.match(persisted.error,/Choose duration and presenter/)
 assert.ok(fs.existsSync(path.join(store,job.id+'.json')))

 const restarted=await import('./episodes.mjs?checkpoint-test=restart')
 assert.equal(restarted.getStoryGeneration(job.id).status,'paused')
 const resumed=restarted.resumeStoryGeneration(job.id)
 assert.equal(resumed.status,'running')
 await new Promise(resolve=>setTimeout(resolve,20))
 assert.equal(restarted.getStoryGeneration(job.id).status,'paused')
 console.log('PASS story job state survives module restart and can resume from its persisted checkpoint')
}finally{
 fs.rmSync(root,{recursive:true,force:true})
}
