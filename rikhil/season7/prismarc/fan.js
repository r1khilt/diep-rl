import {shot} from '../phase/lock.js'

// Require at least two different fan widths and a center projectile at
// the rival's observed location. Differing angles reject parallel gun pairs.
export function fan(){
 let center=-Infinity,seen=Array(6).fill(-Infinity)
 return f=>{
   const b=f.entities.find(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===34)
   if(!b)return false
   const row=[]
   for(const q of f.entities){
    if(q.self||q.color!==15||q.sides!==1||![10,14].includes(q.radius))continue
    const x=q.x-b.x,y=q.y-b.y,r=x*x+y*y
    if(r>=40**2&&r<=78**2){
     if(q.radius===14)center=f.tick
     else row.push({x,y,radius:10})
    }
   }
   const s=shot(row)
   if(s?.group)seen[s.group]=f.tick
   return f.tick-center<=60&&seen.filter(x=>f.tick-x<=60).length>=2
 }
}
