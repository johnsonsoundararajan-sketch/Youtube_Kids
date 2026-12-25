import fs from 'node:fs'
const root='public/art/',manifest={}
const icon={croissant:'1f950',biscuit:'1f36a',bread:'1f35e',donut:'1f369',banana:'1f34c',apple:'1f34e',money:'1f4b5',bouquet:'1f490',motorcycle:'1f3cd',car:'1f697',phone:'1f4f1',laptop:'1f4bb',bag:'1f6cd',door:'1f6aa',window:'1fa9f',plate:'1f37d',sofa:'1f6cb',plant:'1fab4',cake:'1f9c1',juice:'1f964'}
for(const [id,code] of Object.entries(icon)){
 const file=code+'.svg',data=fs.readFileSync(root+file,'utf8')
 if(!data.includes('viewBox="0 0 36 36"')||/<script|href=|onload=/i.test(data))throw Error(file)
 manifest[id]={id,name:id,category:'Set decoration',source:'https://github.com/twitter/twemoji/blob/v14.0.2/assets/svg/'+file,author:'Twitter, Inc and other contributors',license:'CC BY 4.0',path:'/art/'+file,style:'Flat colour vector',angles:['front'],anchor:[.5,.5],dimensions:[36,36]}
}
const defs='<defs>'+[['steel','#435761','#e4ece8','#91aaaf','#fff5d9','#64757d'],['tea','#732d15','#ae481e','#dc762e','#c05422','#833218'],['wood','#562e25','#ac623b','#c77d47','#a95833','#633527'],['glaze','#284d59','#347981','#479594','#39767b','#264956'],['cream','#deb276','#ffedad','#fee5a7','#ffe4af','#db9654']].map(([id,...c])=>'<linearGradient id="'+id+'">'+c.map((v,i)=>'<stop offset="'+i/4+'" stop-color="'+v+'"/>').join('')+'</linearGradient>').join('')+'</defs>'
const save=(id,w,h,body,category='Props',anchor=[.5,.6])=>{
 fs.writeFileSync(root+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+defs+'<g stroke-linecap="round" stroke-linejoin="round">'+body+'</g></svg>')
 manifest[id]={id,name:id,category,source:'./make-art.mjs',author:'Triple Circuit',license:'Original project art',style:'Illustrated vector',path:'/art/'+id+'.svg',angles:['front','slightly elevated'],dimensions:[w,h],anchor}
}
const copies=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
save('glass',112,152,`<path d="M5 14Q55 -3 107 14L94 136Q61 157 19 137Z" fill="#b8e5de" fill-opacity=".72" stroke="#393935" stroke-width="4"/>
<path fill="url(#tea)" d="M11 31Q47 17 101 31L89 128Q60 143 23 128Z"/>
<ellipse cx="56" cy="32" rx="45" ry="11" fill="#ffcb79"/><ellipse cx="57" cy="32" rx="36" ry="8" fill="#bd5f28"/>
<path d="M5 14C5 1 105 0 107 14C108 28 4 28 5 14Z" fill="none" stroke="#fdf6d7" stroke-width="5"/>
<path d="M18 19L29 116M93 33L85 121M26 134Q55 145 87 134" stroke="white" opacity=".58" fill="none" stroke-width="6"/>
${copies(6,i=>'<path d="M'+(24+i*13)+' 66l'+(5-i*2)+' 60" stroke="#ffe8ad" opacity=".4" stroke-width="3"/>')}
<path d="M11 54Q55 66 100 54" stroke="#522415" fill="none" stroke-width="3"/>`)
save('cup',172,130,`<path d="M117 33Q179 12 160 65Q153 91 116 93" stroke="#4f2b29" stroke-width="21" fill="none"/><path d="M119 33Q179 12 160 65Q153 91 116 93" stroke="#ffe9c3" stroke-width="14" fill="none"/>
<path d="M5 21Q8 103 38 116Q70 131 105 115Q132 93 134 21" fill="url(#cream)" stroke="#582d21" stroke-width="5"/>
<ellipse cx="69" cy="23" rx="64" ry="18" fill="#fffbde" stroke="#672e22" stroke-width="4"/><ellipse cx="69" cy="26" rx="55" ry="13" fill="#693220"/><path d="M44 25q22 -13 49 1t-26 3t9-3" stroke="#f3bc8a" stroke-width="4" fill="none"/><path d="M14 62Q64 89 124 62L120 80Q66 106 18 80" fill="#286568"/>`)
save('kettle',372,310,`<path d="M99 188C36 -47 364 -43 302 182" fill="none" stroke="#342830" stroke-width="22"/><path d="M103 62Q187 -34 291 64" fill="none" stroke="#573b2e" stroke-width="30"/>
<path d="M101 174Q56 181 31 93L5 89Q29 206 110 249" fill="url(#steel)" stroke="#252730" stroke-width="7"/>
<path d="M126 118Q70 156 78 260C102 320 328 311 345 260Q366 169 287 118Z" fill="url(#steel)" stroke="#282732" stroke-width="7"/>
<path d="M82 243Q200 295 345 243L341 264Q223 323 85 265Z" fill="#405861"/><path d="M116 146L98 216M123 154L114 189M60 185L27 124" stroke="white" stroke-width="9" opacity=".67"/>
<path d="M106 125Q203 39 310 125Q228 158 106 125Z" fill="url(#steel)" stroke="#353338" stroke-width="7"/><path d="M199 92l-11-26h44l-10 27" fill="#34262b"/><ellipse cx="210" cy="66" rx="31" ry="13" fill="#733828"/>
<ellipse cx="19" cy="92" rx="17" ry="6" fill="#342948"/><path d="M179 188q32-17 66 0v35q-36 20-66 0Z" fill="#a03126"/><text x="212" y="212" text-anchor="middle" fill="#ffefbe" font-size="20" font-weight="bold">TEA</text>`)
save('bench',540,324,`<g stroke="#382e31" stroke-width="6" fill="url(#wood)"><path d="M47 13H70V295H45ZM468 13H491L497 294H470Z"/><path d="M22 151H50L42 318H9ZM483 151H512L531 318H501Z"/><path d="M38 226H495V247H38Z"/>${copies(3,i=>'<rect x="20" y="'+(4+i*40)+'" rx="6" width="500" height="39"/>')}<path d="M25 126H507L535 165H5Z" fill="#dd925a"/><path d="M5 165H535V191H5Z"/></g><path d="M41 146H499M41 25H496" stroke="#ffe0a0" opacity=".6" stroke-width="4"/>`,'Furniture',[.5,1])
save('table',640,380,`<path d="M52 37H108L83 374H39ZM528 37H584L606 374H557Z" fill="url(#wood)" stroke="#39232a" stroke-width="8"/><path d="M82 271L561 271V302H79Z" fill="#794032"/><path d="M6 32L36 4H604L635 32V77H6Z" fill="url(#glaze)" stroke="#1e353a" stroke-width="7"/><path d="M8 32H631L602 6H36Z" fill="#8bc0ad"/><path d="M8 38H630" stroke="#d5edc1" stroke-width="6"/><path d="M59 100H94M540 100H576" stroke="#f7ca83" stroke-width="6"/>`,'Furniture',[.5,0])
save('jar',154,214,`<path d="M29 19V38Q6 43 6 67V188Q9 212 79 209Q148 214 148 188V67Q148 43 128 37V19Z" fill="#add3cc" fill-opacity=".6" stroke="#473438" stroke-width="6"/>${copies(11,i=>'<rect x="'+(16+i%3*5)+'" y="'+(58+i*12)+'" width="112" height="18" rx="9" fill="'+(i%2?'#eaaa50':'#ffd278')+'" stroke="#995423" stroke-width="3"/>')}<path d="M24 55V173M126 53V123" opacity=".68" stroke="white" stroke-width="10"/><rect x="17" y="3" width="120" height="28" rx="9" fill="#a63d29" stroke="#52252a" stroke-width="5"/><path d="M32 11H120" stroke="#ff9261" stroke-width="4"/>`)
for(const cafe of [false,true]){
const teal=cafe?'#512e31':'#155557',red=cafe?'#397467':'#b8392a'
save(cafe?'cafe':'chai',1920,1080,`<defs>
<pattern id="brick" width="144" height="68" patternUnits="userSpaceOnUse"><path d="M0 0H144M0 34H144M72 0V34M0 34V68" stroke="#ffe4b2" stroke-width="3" opacity=".23"/></pattern>
<pattern id="floor" width="216" height="94" patternUnits="userSpaceOnUse"><path d="M0 0H216V94H0Z" stroke="#785443" fill="#d7a775" stroke-width="2"/><path d="M108 0L216 47 108 94 0 47Z" fill="#e8bd88"/></pattern></defs>
<rect width="1920" height="1080" fill="#d8ad72"/>
<path d="M0 133H1920V827H0Z" fill="${cafe?'#955746':'#328178'}"/>
<path d="M0 150H1920V825H0Z" fill="url(#brick)"/>
<path d="M0 812H1920V1080H0Z" fill="url(#floor)"/>
<path fill="#4a2726" opacity=".25" d="M0 808H1920V894L0 860Z"/>
<path fill="#312b2e" d="M39 170H1881V252H39Z"/>
${copies(4,i=>`<g transform="translate(${53+i*457} 253)"><rect width="435" height="359" fill="#582f29"/><rect x="13" y="13" width="409" height="334" fill="#744133"/>
${copies(2,k=>`<g transform="translate(0 ${k*156})">${copies(10,j=>`<g transform="translate(${23+40*j} ${40+j%3*5})"><path fill="${['#d7613c','#deb25c','#efdbac','#779c75'][Math.floor(j/3)+k>3?0:Math.floor(j/3)+k]}" d="M0 0H35V91H0Z"/><path d="M2 13H32V57H2Z" fill="#ffffff44"/><path d="M5 60H29M5 68H23" stroke="#542921" stroke-width="3"/></g>`)}<path d="M0 135H434V154H0Z" fill="url(#wood)"/><path d="M0 135H434" stroke="#f6b569" stroke-width="7"/></g>`)}
<path d="M12 11H192L74 345H12ZM220 11H258L140 345H102Z" opacity=".09" fill="white"/></g>`)}
<path d="M0 588H1920V822H0Z" fill="${teal}"/>
${copies(16,i=>`<rect x="${i*120+5}" y="623" width="108" height="180" rx="6" stroke="#ffe098" stroke-opacity=".35" stroke-width="4" fill="none"/>`)}
<path d="M0 560H1920V621H0Z" fill="url(#wood)"/><path d="M0 562H1920V583H0Z" fill="#ffc470"/>
<path d="M0 0H1920V159H0Z" fill="${teal}"/><path d="M0 11H1920M0 128H1920" stroke="#e9b965" stroke-width="6"/>
<text x="960" y="95" fill="#ffe7a7" text-anchor="middle" font-family="Nirmala UI, sans-serif" font-size="70" font-weight="bold">${cafe?'மதராஸ்   •   FILTER COFFEE':'முருகன்   டீ   ஸ்டால்'}</text>
<g fill="#fbe9b7" font-family="Georgia" font-weight="bold" font-size="34" text-anchor="middle"><text x="216" y="82">${cafe?'EST. 1986':'TEA   •   ₹ 12'}</text><text x="1704" y="82">${cafe?'FRESH  ROAST':'VADAI   •   ₹ 10'}</text></g>
${copies(24,i=>`<path d="M${i*80} 138h81v67q-40 63-81 0Z" fill="${i%2?'#ffe8b8':red}"/><path d="M${i*80} 203q40 63 81 0" fill="none" stroke="#481e21" opacity=".18" stroke-width="9"/>`)}
${[92,702,1215,1828].map(x=>`<g transform="translate(${x} 226)"><path d="M0 0V83" stroke="#33242b" stroke-width="8"/><ellipse cy="125" rx="80" ry="76" fill="#ffdf7e33"/><ellipse cy="125" rx="26" ry="32" fill="#fff9c6"/><path d="M-68 120Q0 6 68 120Z" fill="#234348" stroke="#492b23" stroke-width="5"/><path d="M-67 120H67" stroke="#fac26a" stroke-width="8"/></g>`).join('')}`,'Environment',[.5,.94])
}
fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2))
