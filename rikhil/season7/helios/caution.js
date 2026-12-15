// Suppress irregular aim early, before the stricter rule can authorize a
// specialist. A center disk and a matched off-axis pair constitute a warning.
// Sprayer, Hunter and Predator also use both radii, so require separation.
export function caution(){
  let center=-Infinity,pair=-Infinity,at
  return (f,b)=>{
    if(at!==undefined)return true
    if(!b)return false
    const side=[]
    for(const q of f.entities){
      if(q.self||q.color!==15||q.sides!==1||![10,14].includes(q.radius))continue
      const x=q.x-b.x,y=q.y-b.y,r=Math.hypot(x,y)
      if(r<32||r>156)continue
      if(q.radius===14){center=f.tick;continue}
      for(const p of side){
        if(Math.abs(p.r-r)>18)continue
        const phi=Math.abs(Math.atan2(x*p.y-y*p.x,x*p.x+y*p.y))
        const g=Math.round(6*phi/Math.PI)
        if(g>=1&&g<=5&&Math.abs(phi-g*Math.PI/6)<.18)pair=f.tick
      }
      side.push({x,y,r})
    }
    if(f.tick-center<=58&&f.tick-pair<=58)at=f.tick
    return at!==undefined
  }
}
