// Infer a style from visible shapes only. There is no opponent class,
// health, build, seed or access to a simulator object in this switch.
export function response(config,base,scale){
  const variants=Object.fromEntries(['volley','heavy','swarm','minions','rush'].map(k=>[k,{...base,...config[k]}]))
  let lastBig=-500,lastTri=-500,lastSmall=-500,lastMinion=-500,lastThreat=-500
  return (f,t)=>{
    let count=0
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      const r=o.radius*scale
      if(o.sides===4&&r>28){lastMinion=t;continue}
      if(r>33.5)continue
      if(r>21&&o.sides===1)lastBig=t
      else if(o.sides===3)lastTri=t
      else if(r<12)lastSmall=t
      count++
    }
    if(count)lastThreat=t
    const key=t-lastMinion<160?'minions':
      t-lastBig<110?'heavy':t-lastTri<95?'swarm':
      t>20&&t-lastThreat>20?'rush':
      count||t-lastThreat<=20||t-lastSmall<=20?'volley':'base'
    return variants[key]||base
  }
}
