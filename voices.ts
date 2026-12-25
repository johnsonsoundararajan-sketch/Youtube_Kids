export const profiles=[
 ['John','Friendly Chennai Tamil, curious pickup, dry finish'],
 ['Senior Crush','Warm, understated, amused English switch'],
 ['Ram','Relaxed, lower register, unhurried'],
 ['Siva','Quick, conversational, playful disbelief'],
 ['Priyanka','Bright and direct, measured punchlines'],
 ['Meera','Soft and composed, quiet irony'],
 ['Aari','Upload a voice recording'],
 ['J','Shared John voice profile']
]
export async function readTake(file:File){
 if(file.size>12000000)throw Error('Choose a file under 12 MB.')
 const ctx=new AudioContext({sampleRate:22050})
 try{
 const audio=await ctx.decodeAudioData(await file.arrayBuffer())
 if(audio.duration>30)throw Error('Record a single short line, under thirty seconds.')
 const samples=new Int16Array(audio.length)
 for(let i=0;i<audio.length;i++){
 let v=0
 for(let n=0;n<audio.numberOfChannels;n++)v+=audio.getChannelData(n)[i]
 samples[i]=Math.min(32767,Math.max(-32767,v*32767/audio.numberOfChannels))
 }
 const bytes=new Uint8Array(samples.buffer)
 let data=''
 for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return {pcm:btoa(data),url:URL.createObjectURL(file)}
 }finally{await ctx.close()}
}
