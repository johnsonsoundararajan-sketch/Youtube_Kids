// All network calls are replaced before loading the OAuth module. No real account or video.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
const base=fs.mkdtempSync('rig-check/oauth-')
process.chdir(base)
Object.assign(process.env,{TC_GOOGLE_CLIENT_ID:'fixture',TC_GOOGLE_CLIENT_SECRET:'fixture-secret',TC_TOKEN_KEY:randomBytes(32).toString('hex')})
let refreshed=false,body,quota=false,chunks=0
globalThis.fetch=async(url,opt)=>{
 if(url.endsWith('/token')){
 if(opt.body.includes('grant_type=refresh_token'))refreshed=true
 return Response.json({access_token:'test-access',refresh_token:'test-refresh',expires_in:3600})
 }
 if(url.includes('/channels?'))return Response.json({items:[{id:'fixture-channel',snippet:{title:'Local fixture',customUrl:'@fixture'}}]})
 if(url.includes('/revoke'))return Response.json({})
 if(url.includes('uploadType=resumable')){
 if(quota)return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403})
 body=JSON.parse(opt.body)
 return new Response(null,{headers:{location:'https://www.googleapis.com/test-upload'}})
 }
 if(url.endsWith('/test-upload')){
 chunks++
 if(chunks===1)return new Response(null,{status:503})
 if(chunks===2)return new Response(null,{status:308,headers:{Range:'bytes=0-8388607'}})
 return Response.json({id:'offline-fake',status:{privacyStatus:'private',publishAt:body.status.publishAt}})
 }
 throw Error('Unexpected transport')
}
const yt=await import('./youtube.mjs')
const {validateSettings}=await import('./publish.mjs')
const uid='test',uri=new URL(yt.buildYouTubeAuthUrl(uid))
assert.equal(uri.searchParams.get('access_type'),'offline')
assert.ok(!uri.href.includes('fixture-secret'))
const state=uri.searchParams.get('state')
await assert.rejects(yt.handleYouTubeOAuthCallback('code',state+'X'))
await yt.handleYouTubeOAuthCallback('code',state)
const path='.tc-private/tokens/youtube_tokens.enc.json',raw=fs.readFileSync(path,'utf8')
assert.ok(!raw.includes('test-refresh')&&!raw.includes('test-access'))
const vault=JSON.parse(raw);vault.test.expiresAtMs=0;fs.writeFileSync(path,JSON.stringify(vault))
assert.equal((await yt.getYouTubeConnectionStatus(uid)).status,'connected');assert.ok(refreshed)
fs.mkdirSync('renders/stub',{recursive:true})
fs.writeFileSync('renders/stub/example.mp4',Buffer.alloc(8388610))
const params={uid,channelId:'fixture-channel',storyId:'stub',videoFilename:'example.mp4',idempotencyKey:'one',title:'Test',description:'Test',tags:['comedy'],mode:'schedule',scheduledAtUtc:new Date(Date.now()+86400000).toISOString(),privacyStatus:'private',categoryId:'23',kids:false,synthetic:true}
validateSettings(params)
for(const patch of [{privacyStatus:'public'},{scheduledAtUtc:'2020-01-01'},{kids:null},{synthetic:null}])assert.throws(()=>validateSettings({...params,...patch}))
async function wait(j){for(let n=0;n<200&&j.status==='uploading';n++)await new Promise(r=>setTimeout(r,20))}
const job=yt.startYouTubeResumableUpload(params)
assert.equal(yt.startYouTubeResumableUpload(params).jobId,job.jobId)
await wait(job);assert.equal(job.status,'scheduled',job.error);assert.equal(chunks,3)
assert.equal(body.status.publishAt,params.scheduledAtUtc);assert.equal(body.status.containsSyntheticMedia,true)
quota=true
const other=yt.startYouTubeResumableUpload({...params,idempotencyKey:'two'})
await wait(other);assert.match(other.error,/quota/i)
await yt.disconnectYouTubeChannel(uid)
assert.equal((await yt.getYouTubeConnectionStatus(uid)).status,'disconnected')
fs.unlinkSync('renders/stub/example.mp4')
console.log('PASS offline OAuth, token refresh, disconnect, schedule rules, resumable transfer, duplicate protection and quota fixture')
