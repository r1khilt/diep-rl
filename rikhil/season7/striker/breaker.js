// A square enemy body is visible before its orbiting minions arrive.
// Close immediately to put the body between us and the orbiting screen.
export const breach={
  gap:85,turn:75,orbit:0,chase:.65,center:0,border:0,avoid:.1,
  horizon:13,margin:8,lead:.55,extra:2,stack:1,arc:0,weave:0,press:0
}

// Optional late pressure against sustained gunfire. No opponent stats
// or HP are available. Gate commitment on our own visible health.
export function breaker(config,common){
  const factory={...common,...breach,...config.factory}
  const pressure={...common,...config.volley}
  const {start=700,health=.45,range=950}=config
  let box=false,round=-1000,lastBody=-1000
  return (f,t,profile,rival)=>{
    if(box)return factory
    let pellets=0
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      if(o.sides===4&&o.radius===31){box=true;return factory}
      if(o.sides===1&&(o.radius===10||o.radius===14))pellets++
    }
    if(pellets>=2)round=t
    if(rival&&Math.hypot(rival.x-f.gridX,rival.y-f.gridY)<range)lastBody=t
    if(config.volley&&profile===common&&t-round<45&&t-lastBody<15&&t>=start&&f.healthFraction>=health)return pressure
    return profile
  }
}
