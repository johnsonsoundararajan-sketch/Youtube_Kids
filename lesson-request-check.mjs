import assert from 'node:assert/strict'
import {createLessonRequestManager} from './lesson-request.mjs'

const waits=[]
let calls=0
const headers=(values={})=>new Headers(values)
const manager=createLessonRequestManager({
 retries:4,
 retryDelays:[5,15,30,60],
 minIntervalMs:0,
 sleep:async ms=>waits.push(ms),
 random:()=>0,
 fetchImpl:async()=>{
  calls++
  return calls<3
   ?new Response(JSON.stringify({error:{message:'request limit exceeded'}}),{status:429,headers:headers()})
   :new Response(JSON.stringify({ok:true}),{status:200,headers:headers()})
 }
})
const result=await manager('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'{}'},1000)
assert.equal(result.ok,true)
assert.equal(result.attempts,3)
assert.deepEqual(waits,[6,17])

let dailyCalls=0
const daily=createLessonRequestManager({retries:4,minIntervalMs:0,sleep:async()=>{},fetchImpl:async()=>{
 dailyCalls++
 return new Response(JSON.stringify({error:{message:'PerDay quota exhausted'}}),{status:429})
}})
const exhausted=await daily('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'{}'},1000)
assert.equal(exhausted.quotaKind,'daily')
assert.equal(dailyCalls,1)

const limitKinds=createLessonRequestManager({retries:0,minIntervalMs:0,fetchImpl:async(_url,init)=>new Response(JSON.stringify({error:{message:init.body}}),{status:429})})
const tokenLimit=await limitKinds('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'Tokens per minute quota exceeded'},1000)
assert.equal(tokenLimit.quotaKind,'tokens_per_minute')
const requestLimit=await limitKinds('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'Requests per minute limit exceeded'},1000)
assert.equal(requestLimit.quotaKind,'requests_per_minute')
const unknownLimit=await limitKinds('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'quota exceeded'},1000)
assert.equal(unknownLimit.quotaKind,'rate')
assert.match(unknownLimit.errorText,/did not identify a specific quota/)

let retryAfterCalls=0
const retryAfter=createLessonRequestManager({retries:2,minIntervalMs:0,sleep:async ms=>waits.push(ms),random:()=>0,fetchImpl:async()=>{
 retryAfterCalls++
 return retryAfterCalls===1
  ?new Response('busy',{status:429,headers:headers({'Retry-After':'2'})})
  :new Response('{}',{status:200})
}})
const delayed=await retryAfter('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'retry-after'},1000)
assert.equal(delayed.ok,true)
assert.equal(waits.at(-1),2200)

let duplicateCalls=0
const duplicate=createLessonRequestManager({retries:0,minIntervalMs:0,fetchImpl:async()=>{
 duplicateCalls++
 await new Promise(resolve=>setTimeout(resolve,10))
 return new Response('{"ok":true}',{status:200})
}})
const sameA=duplicate('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'same'},1000)
const sameB=duplicate('test','https://generativelanguage.googleapis.com/v1beta/models/test',{method:'POST',body:'same'},1000)
await Promise.all([sameA,sameB])
assert.equal(duplicateCalls,1)
console.log('PASS bounded 429 retries, Retry-After, quota classification, and retry delays')
