import {published,rejected} from './episodes.mjs'
import fs from 'node:fs'
import {parseEnv} from 'node:util'
import * as yt from './youtube.mjs'
import {jobs,hash,fileHash} from './production.mjs'
import {packageVideo,ideas} from './editorial.mjs'
const uid='local-studio',pending=new Map()
export function validateSettings(s){
 if(!['now','schedule'].includes(s.mode)||!['private','unlisted','public'].includes(s.privacyStatus)||!['27','23','1','24','22'].includes(s.categoryId)||typeof s.kids!=='boolean'||typeof s.synthetic!=='boolean')throw Error('Complete audience, disclosure, category and visibility')
 if(s.mode==='schedule'&&(s.privacyStatus!=='private'||!Number.isFinite(Date.parse(s.scheduledAtUtc))||Date.parse(s.scheduledAtUtc)<=Date.now()+60000))throw Error('Schedule a private upload more than one minute ahead')
}
export function loadConfig(){
 const env=fs.existsSync('.env')?parseEnv(fs.readFileSync('.env','utf8')):{}
 for(const key of ['TC_GOOGLE_CLIENT_ID','TC_GOOGLE_CLIENT_SECRET','TC_TOKEN_KEY'])if(key in env)process.env[key]=env[key]
 return !!(yt.isYouTubeOAuthConfigured()&&/^[0-9a-f]{64}$/i.test(process.env.TC_TOKEN_KEY||''))
}
export async function studio(req,res,url,json){
 const path=url.pathname
 if(!path.startsWith('/studio/')&&path!=='/auth/youtube/callback')return false
 const ready=loadConfig()
 if(path==='/auth/youtube/callback'){
 const state=url.searchParams.get('state'),digest=hash(state||'')
 const until=pending.get(digest);pending.delete(digest)
 if(!ready||!until||until<Date.now()||!req.headers.cookie?.split('; ').includes('tc_state='+digest)||!url.searchParams.get('code'))throw Error('Authorization cancelled or expired. Reconnect.')
 await yt.handleYouTubeOAuthCallback(url.searchParams.get('code'),state)
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.end('<p>Channel connected. You may close this tab.</p><script>window.close()</script>');return true
 }
 if(req.method!=='POST')throw Error('Use the studio controls')
 let raw='';req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;if(raw.length>100000)throw Error('Request too large')}
 const b=JSON.parse(raw||'{}'),j=jobs.get(b.id)
 const done=x=>{json(x);return true}
 if(path==='/studio/ideas')return done(await ideas(b))
 if(path==='/studio/status')return done(ready?await yt.getYouTubeConnectionStatus(uid):{status:'disconnected',oauthConfigured:false,redirectUri:yt.getYouTubeRedirectUri()})
 if(path==='/studio/connect'){
 if(!ready)throw Error('Configure TC_GOOGLE_CLIENT_ID, TC_GOOGLE_CLIENT_SECRET and TC_TOKEN_KEY on the server. Redirect URI '+yt.getYouTubeRedirectUri())
 const link=yt.buildYouTubeAuthUrl(uid),digest=hash(new URL(link).searchParams.get('state'))
 pending.set(digest,Date.now()+600000)
 res.setHeader('Set-Cookie','tc_state='+digest+'; HttpOnly; SameSite=Lax; Max-Age=600; Path=/auth/youtube/callback')
 return done({link})
 }
 if(path==='/studio/disconnect'){await yt.disconnectYouTubeChannel(uid);return done({status:'disconnected'})}
 if(path==='/studio/progress'){const upload=yt.getUploadJob(b.jobId,uid);if(!upload)throw Error('Upload unavailable');return done({...upload,error:undefined,problem:upload.error})}
 if(j&&rejected(j.id))throw Error("Source validation failed. Regenerate the story.")
 if(!j||j.cancel||j.progress!==100)throw Error('Review a verified render first')
 if(path==='/studio/approve'){
 if(await fileHash(j.dir+'/'+j.filename)!==j.digest)throw Error('Video verification failed')
 j.approved=j.digest;j.meta=null
 return done(packageVideo(j.plan))
 }
 if(j.approved!==j.digest)throw Error('Video needs approval')
 if(path==='/studio/metadata'){
 const m=b.metadata
 if(!m?.title?.trim()||m.title.length>100||/[<>]/.test(m.title+m.description)||Buffer.byteLength(m.description)>5000||m.tags.length>480)throw Error('Check title, description and tags against YouTube limits')
 j.meta=m;fs.writeFileSync(j.dir+'/metadata.json',JSON.stringify({id:j.id,metadata:m},null,2));return done({approved:true})
 }
 if(path!=='/studio/upload'||!ready||!j.meta||JSON.stringify(j.meta)!==JSON.stringify(b.metadata)||b.confirm!==j.id)throw Error('Explicit confirmation of this video and metadata required')
 validateSettings(b)
 const status=await yt.getYouTubeConnectionStatus(uid)
 if(status.status!=='connected'||!b.channelId||status.channel.channelId!==b.channelId)throw Error('Channel changed. Reconnect and review.')
 if(await fileHash(j.dir+'/'+j.filename)!==j.digest)throw Error('Video changed. Re-render.')
 const key=hash(b.channelId+j.digest),lock=j.dir+'/upload.json'
 if(fs.existsSync(lock))throw Error('Upload already attempted. Verify the result in YouTube Studio before retrying.')
 fs.writeFileSync(lock,JSON.stringify({key,state:'initiating'}),{flag:'wx'})
 const job=yt.startYouTubeResumableUpload({uid,storyId:j.id,channelId:b.channelId,idempotencyKey:key,videoFilename:j.filename,title:j.meta.title,description:j.meta.description,tags:j.meta.tags.split(','),categoryId:b.categoryId,language:j.plan.language,mode:b.mode,privacyStatus:b.privacyStatus,scheduledAtUtc:b.scheduledAtUtc,kids:b.kids,synthetic:b.synthetic})
 const save=()=>{fs.writeFileSync(lock,JSON.stringify(job,null,2));published(j.id,job.status)}
 save()
 const timer=setInterval(()=>{save();if(job.status!=='uploading')clearInterval(timer)},1000)
 return done(job)
}
