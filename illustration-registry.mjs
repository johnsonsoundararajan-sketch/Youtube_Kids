import registry from './registry.json' with {type:'json'}

export const READY_ILLUSTRATIONS=Object.freeze(Object.keys(registry))

const rules=[
 ['solar',/\b(?:sun|solar system|planet|mars|mercury|venus|jupiter|saturn|neptune|uranus|asteroid|orbit|moon)\b|சூரியன்|சூரிய குடும்பம்|கோள்|செவ்வாய்|புதன்|வெள்ளி|வியாழன்|சனி|நிலவு|நிலா|சுற்றுப்பாதை/i],
 ['earth',/\bearth\b|பூமி|புவி/i],
 ['phone',/\b(?:phone|smartphone|mobile|gps|wifi|wireless)\b|கைப்பேசி|தொலைபேசி|மொபைல்|வைஃபை/i],
 ['computer',/\b(?:computer|internet|network|server|ai|chip|circuit|electricity)\b|கணினி|இணையம்|மின்சுற்று|மின்சாரம்/i],
 ['laptop',/\blaptop\b|மடிக்கணினி/i],
 ['carFront',/\b(?:car|vehicle|automobile|driving)\b|கார்|வாகனம்/i],
 ['bike',/\b(?:bike|bicycle|motorcycle)\b|மிதிவண்டி|மோட்டார் சைக்கிள்/i],
 ['cloud',/\b(?:cloud|weather|water cycle|rain|atmosphere|temperature|climate)\b|மேகம்|மழை|நீர்ச் சுழற்சி|வளிமண்டலம்|வெப்பநிலை/i],
 ['flowers',/\b(?:flower|flowers|garden|bouquet)\b|மலர்|பூங்கொத்து/i],
 ['plant',/\b(?:plant|tree|leaf|leaves|photosynthesis)\b|செடி|மரம்|இலை|ஒளிச்சேர்க்கை/i],
 ['fruit',/\b(?:fruit|apple|food|nutrition)\b|பழம்|ஆப்பிள்|உணவு|ஊட்டச்சத்து/i],
 ['fan',/\b(?:fan|air flow|airflow|ventilation)\b|மின்விசிறி|காற்றோட்டம்/i],
 ['kettle',/\b(?:kettle|boil|boiling|steam)\b|கெட்டில்|கொதிக்|ஆவி/i],
 ['atlas',/\b(?:map|continent|country|geography|location)\b|வரைபடம்|கண்டம்|நாடு|புவியியல்|இருப்பிடம்/i]
]

const elementIllustrations={
 earth:'earth',sun:'solar',solar_system:'solar',planets:'solar',mars:'solar',moon:'solar',
 planet_rotation:'solar',orbital_path:'solar',satellite:'solar',rocket:'solar',
 mobile_phone:'phone',wifi_signal:'phone',computer:'computer',laptop:'laptop',
 internet_network:'computer',server:'computer',ai_network:'computer',circuit:'computer',
 cloud_computing:'computer',electric_vehicle:'carFront',water_cycle:'cloud',
 temperature:'cloud',map:'atlas'
}

export function resolveStoryIllustration(proposed,context='',elements=[]){
 const text=String(context||'')
 for(const [id,pattern] of rules)if(pattern.test(text)&&Object.hasOwn(registry,id))return id
 for(const element of elements){
  const id=typeof element==='string'?element:element?.id
  const illustration=elementIllustrations[id]
  if(illustration&&Object.hasOwn(registry,illustration))return illustration
 }
 if(typeof proposed==='string'&&Object.hasOwn(registry,proposed))return proposed
 return Object.hasOwn(registry,'atlas')?'atlas':READY_ILLUSTRATIONS[0]
}
