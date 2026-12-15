// A pellet touching a visible body indicates pressure. No health estimate
// is needed for the opponent. A series of visible contacts opens a short
// window for closing in, provided our own health still supports a trade.
export const finishDefaults={
  start:620,late:1250,minimum:.39,urgent:.56,hits:3,cool:55,duration:105,window:250
}
export function opening(config){
  const p={...finishDefaults,...config}
  const contacts=[]
  let previous=1,lastDamage=-Infinity,until=-Infinity
  return (f,t,rival)=>{
    if(f.healthFraction<previous)lastDamage=t
    previous=f.healthFraction
    while(contacts.length&&contacts[0]<t-p.window)contacts.shift()
    if(rival)for(const o of f.entities){
      if(o.self||o.color!==2||o.sides!==1||o.radius!==10&&o.radius!==14)continue
      if((o.x-rival.x)**2+(o.y-rival.y)**2<(34.2+o.radius)**2)contacts.push(t)
    }
    if(t<p.start||previous<p.minimum)return false
    if(t>=p.late&&previous>=p.urgent)return true
    if(t-lastDamage>=p.cool&&contacts.length>=p.hits){
      contacts.length=0
      until=t+p.duration
    }
    return t<until
  }
}
