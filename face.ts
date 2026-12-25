// aperture, horizontal scale, teeth, tongue, corner lift
const shapes:Record<string,number[]>={
 rest:[0,1,0,0,0],MBP:[0,.95,0,0,0],A:[.94,1,.27,.5,.12],E:[.53,1.09,.65,.14,.25],
 I:[.34,1.13,.72,0,.33],O:[.76,.72,.08,.17,0],U:[.43,.64,0,0,0],FV:[.22,.95,.94,0,.04],
 LTDN:[.36,1,.42,.65,.13],retroflex:[.43,.96,.35,.76,.11],velar:[.48,1,.27,.29,.1],S:[.19,1.05,.87,0,.15],
 smile:[.29,1.12,.8,0,.7],laugh:[1,1.14,.64,.55,.9],surprise:[.65,.73,.07,.08,0]
}
// Native smile width, centerline slope, curve, source tooth band, opening,
// tongue tint and cavity tint calibrated in units of interocular distance.
const faces=[
 [0.405,0,.019,.006,.25,[199,93,82],[81,31,28]],
 [0.355,0,.019,.006,.235,[228,113,111],[114,38,48]],
 [0.447,0,.019,.006,.24,[196,85,77],[72,30,31]],
 [0.406,0,.019,.006,.265,[203,92,79],[76,31,24]],
 [0.366,0,.019,.006,.226,[216,103,92],[109,39,39]],
 [0.36,0,.019,.006,.25,[217,103,97],[106,39,37]],
 [.412,0,.019,.006,.245,[199,93,82],[81,31,28]]
] as const
export function facialRig(id:number){
 const [width,slope,curve,band,opening,tongue,inside]=id===7?[.408,0,.012,.006,.21,[199,93,82],[81,31,28]] as const:faces[id]||faces[0]
 const library=Object.fromEntries(Object.entries(shapes).map(([key,[a,w,t,l,c]])=>[key,[a*opening,w*width,t,l,c]]))
 function pose(cue:any,smile:number){
 const weights=cue?.mix||{}
 const v=[0,0,0,0,0]
 if(!Object.keys(weights).length)return {open:0,width,teeth:0,tongue:0,lift:smile*.24}
 for(const [key,w] of Object.entries(weights))for(let j=0;j<5;j++)v[j]+=(library[key]||library.rest)[j]*Number(w)
 return {open:cue.key==='MBP'?0:v[0]*(.68+.38*cue.energy),width:v[1],teeth:v[2],tongue:v[3],lift:v[4]+smile*.17}
 }
 return {width,slope,curve,band,tongue,inside,library,pose}
}
