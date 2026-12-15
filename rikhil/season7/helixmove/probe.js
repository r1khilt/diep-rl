export function probe(weights,side,base){
 let first,seen,min=Infinity,near=0,contact,firstHit,previous,travel=0
 const act=f=>{
   const a=base(f)
   if(!f?.alive||f.tick===previous)return a
   first??=f.tick
   previous=f.tick
   if(f.healthFraction<.99)firstHit??=f.tick-first
   for(const q of f.entities)if(!q.self&&q.color===15&&q.sides===1&&q.radius===34){
     const d=Math.hypot(q.x,q.y)
     seen??=Math.round(d)
     min=Math.min(min,d)
     if(d<250){contact??=f.tick-first;near++}
     travel+=(a.dx*q.x+a.dy*q.y)/d
   }
   return a
 }
 act.sample=()=>({seen,min:Math.round(min),near,contact,firstHit,travel:Math.round(travel)})
 return act
}
