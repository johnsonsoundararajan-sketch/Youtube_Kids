import registry from './registry.json' with {type:'json'}
export const sets={
 'Tea shop':['chai','teaGlass','kettle','chair','tableTop','biscuit','jar','plant','fan'],
 'Coffee shop':['cafe','cup','kettle','chair','tableTop','biscuit','jar','plant','fan'],
 'Flower shop':['florist','bouquet','bunch','flowers','roses','basket','plant','market','panel'],
 Street:['road','tower','lamp','store','signal','bike','carFront','cloud','grocery'],
 Highway:['road','tower','lamp','signal','bike','carFront','cloud'],
 Office:['studio','panel','chair','tableTop','laptop','computer','plant','fan'],
 Park:['park','cloud','tower','plant'],
 Room:['studio','panel','chair','tableTop','plant','fan'],
 Kitchen:['studio','panel','chair','tableTop','plant','jar','kettle','fruit'],
 Supermarket:['studio','grocery','tableTop','fruit','jar','basket','biscuit']
}
sets['IT company']=sets.Office
export function resolveScene(l){
 const set=Object.hasOwn(sets,l.location)?sets[l.location]:null
 if(!set)throw Error('Missing reviewed environment artwork for '+l.location+'. No substitute was rendered.')
 if(l.sip&&!["chai","cafe"].includes(set[0]))throw Error("Missing drinking setup for "+l.location)
 const extra=l.props.map(p=>p==='cup'&&l.sip?set[1]:p==='food'?'biscuit':p)
 if(l.seated?.length&&!set.includes('chair'))throw Error('Missing seating artwork for '+l.location)
 if(l.door&&!set.includes('panel'))throw Error('Missing animated door for '+l.location)
 const ids=[...new Set([...set,...extra,...(l.decor||[])])]
 for(const id of ids)if(!Object.hasOwn(registry,id))throw Error('Missing licensed artwork for '+id+' at '+l.location)
 return {asset:set[0],assets:ids,artwork:Object.fromEntries(ids.map(id=>[id,registry[id].sha256]))}
}
export function bind(plan){
 const list={}
 for(const l of plan.lines){
 Object.assign(l,resolveScene(l))
 for(const id of l.assets)(list[id]??={...registry[id],scenes:[]}).scenes.push(l.sceneId)
 }
 plan.library=list
 return list
}
export function credits(plan){
 return Object.values(plan.library||{}).map(a=>[a.id,a.source,a.license,a.licenseURL,a.path,a.adapt].join(' | ')).join('\n')
}
