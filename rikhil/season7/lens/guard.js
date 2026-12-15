import {createLens} from './index.js'

// A Streamliner releases its sequence one round at a time. Multiple small
// rounds at the muzzle in the same frame suggest a turret battery or a
// Spread pair. Once seen, keep the original pilot for the rest of the duel.
export function volley(frame,wide=false){
 const body=frame.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
 if(!body)return false
 const near=[]
 for(const q of frame.entities){
   if(q.self||q.color!==15||q.sides!==1||q.radius!==10)continue
   const r=Math.hypot(q.x-body.x,q.y-body.y)
   if(r>(wide?95:73))continue
   for(const a of near){
     // Adjacent Streamliner releases can crowd together along the same
     // bearing. Require a separated pair near the actual launch radius.
     if(wide||Math.hypot(a.x-q.x,a.y-q.y)>18)return true
   }
   near.push(q)
 }
 return false
}
export function createGuardedLens(weights,side,base){
 const lens=createLens(weights,side,base)
 let rejected=false
 const act=f=>{
   if(!rejected&&f?.alive&&volley(f,weights.lens.wide))rejected=true
   return rejected?base(f):lens(f)
 }
 if(lens.sample)act.sample=()=>({...lens.sample(),rejected})
 return act
}
