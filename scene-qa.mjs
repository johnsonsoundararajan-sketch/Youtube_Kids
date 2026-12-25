import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {validateDirection} from './direction.mjs'
import {createHash} from 'node:crypto'

// Decode a bounded sample from each encoded scene. This complements rig and
// timeline checks, and does not claim to recognize poses from image pixels.
export function inspectFilm(file,plan){
 if(!plan.cinema)return
 validateDirection(plan)
 const w=96,h=54,size=w*h,rate=6
 const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-vf','fps='+rate+',scale='+w+':'+h+':flags=area,format=gray','-f','rawvideo','pipe:1'],{maxBuffer:size*(plan.duration+1)*rate})
 if(plan.pacing&&(plan.pacing.coverage<.75||plan.pacing.coverage>.90||plan.pacing.maxSilence>2))throw Error('Dialogue pacing outside production range')
 let still=0
 for(let k=size;k<pixels.length;k+=size){
 let active=0
 for(let j=0;j<size;j++)if(Math.abs(pixels[k+j]-pixels[k+j-size])>2)active++
 still=active<2?still+1:0
 if(still>rate*2)throw Error('Frozen video near '+(k/size/rate).toFixed(1)+'s')
 }
 const results=[]
 let prior=null
 for(const [i,l] of plan.lines.entries()){
 const from=Math.max(0,Math.ceil(l.start*rate-.5)),to=Math.min(pixels.length/size,Math.ceil((l.start+l.duration)*rate-.5))
 const sample=k=>pixels.subarray(k*size,(k+1)*size)
 const middle=sample(Math.floor((from+to-1)/2))
 if(!middle.length)throw Error('No decoded frame for scene '+(i+1))
 const signature=createHash('sha256').update(middle).digest('hex')
 let moving=0,edge=0,delta=0
 for(let k=from+1;k<to;k++){
 const a=sample(k-1),b=sample(k)
 for(let j=0;j<size;j++){
 if(Math.abs(a[j]-b[j])>4){moving++;if(j<size*.54)edge++}
 }
 }
 if(prior)for(let j=0;j<size;j++)delta+=Math.abs(middle[j]-prior[j])
 if((l.vehicle||l.walk||l.grab)&&to-from>2&&moving<12)throw Error('Frozen action in scene '+(i+1))
 if(l.vehicle&&to-from>2&&edge<8)throw Error('No visible travel motion in scene '+(i+1))
 if(prior&&l.location!==plan.lines[i-1].location&&delta/size<2)throw Error('Expected a location change at scene '+(i+1))
 results.push({scene:l.sceneId,location:l.location,physical:l.physical,samples:to-from,moving,upperFrameChanges:edge,meanChange:delta/size,signature})
 prior=middle
 }
 fs.writeFileSync(file+'.visual.json',JSON.stringify(results,null,2))
 return results
}
if(process.argv[1]?.endsWith('scene-qa.mjs')){
 const id=process.argv[2],dir='renders/'+id+'/'
 const plan=JSON.parse(fs.readFileSync(dir+'manifest.json'))
 console.table(inspectFilm(dir+'triple-circuit-'+id+'.mp4',plan).map(({location,moving,meanChange})=>({location,moving,meanChange})))
}
