import fs from 'node:fs'
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:780,height:850}})
const files=fs.readdirSync('public/library',{recursive:true}).filter(f=>f.endsWith('.svg'))
await p.setContent('<style>body{background:#eee;font:14px arial}div{display:inline-block;width:150px;text-align:center}img{display:block;width:128px;height:128px}</style>'+files.map(f=>'<div><img src="data:image/svg+xml;base64,'+fs.readFileSync('public/library/'+f).toString('base64')+'">'+f+'</div>').join(''))
await p.screenshot({path:'rig-check/assets12.jpg',fullPage:true})
}finally{await b.close()}