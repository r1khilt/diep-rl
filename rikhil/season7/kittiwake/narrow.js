// A fading radius-14 disk can pass through these public sizes. Require
// two inbound exposures on distinct frames and reject mixed silhouettes.
const fade=new Set([14,16,17,19,21,23])
export function narrow(){
 let blocked=false,hits=0,last=-Infinity,previous=0,medium=false,long=false
 return f=>{
  if(blocked)return null
  if(previous){
    const gap=f.tick-previous
    if(gap===4||gap===5)medium=true
    if(gap===6)long=true
  }
  previous=f.tick
  const body=f.entities.find(o=>!o.self&&o.color===15&&o.radius===34&&o.sides===1)
  let close=false
  for(const q of f.entities){
   if(q.self||q.color!==15||q===body)continue
   if(q.sides!==1||!fade.has(q.radius)){blocked=true;return null}
   if(body&&q.radius===14){
     const x=q.x-body.x,y=q.y-body.y,r=Math.hypot(x,y)
     if(r>40&&r<145&&x*body.x+y*body.y<-.63*r*Math.hypot(body.x,body.y))close=true
   }
  }
  if(close&&f.tick-last>=4){hits++;last=f.tick}
  if(hits<2)return null
  return medium&&long?'tree':'drift'
 }
}
