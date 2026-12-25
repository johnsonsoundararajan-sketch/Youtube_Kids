export const crossings=[[1,2],[1],[5,10],[2],[1,2]]
export function bridgeState(n){
 const side=new Set()
 let sum=0
 for(let i=0;i<n;i++){
 const group=crossings[i]
 if(!group?.length||group.length>2||new Set(group).size!==group.length)throw Error('Invalid crossing size')
 for(const id of group){
 if(![1,2,5,10].includes(id)||side.has(id)!==Boolean(i%2))throw Error('Traveller must start beside the torch')
 if(i%2)side.delete(id)
 else side.add(id)
 }
 sum+=Math.max(...group)
 }
 return {side,sum}
}
const result=bridgeState(crossings.length)
if(result.sum!==17||result.side.size!==4)throw Error('Incomplete bridge demonstration')
