import assert from 'node:assert/strict'
import {lessonRequest} from './lesson-request.mjs'
const original=global.fetch
try{
 let calls=0
 global.fetch=async()=>{if(!calls++)return {ok:true,status:200,json:async()=>{throw new DOMException('timeout','TimeoutError')}};return Response.json({ok:true})}
 assert.ok((await (await lessonRequest('Story','test',{},100)).json()).ok)
 assert.equal(calls,2)
 global.fetch=async()=>new Response('',{status:503})
 await assert.rejects(lessonRequest('Free voice generation','test',{},100),/Free voice generation did not respond after two attempts/)
 calls=0
 global.fetch=async()=>{calls++;return Response.json({error:{}},{status:429})}
 assert.equal((await lessonRequest('Story','test',{},100)).status,429)
 assert.equal(calls,1)
 console.log('Body timeout recovery, bounded outage and quota handling passed')
}finally{global.fetch=original}