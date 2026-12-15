// A changing radius can mean a fading object. Require a moving
// constant-size circle across two delivered frames plus visible exhaust.
export function rocketLock(){
 let tracked=false,exhaust=false,first,previous,period=36,fire
 return s=>{
  for(const q of s.row){
   if(q.r===8)exhaust=true
   if(q.r!==18)continue
   const v=Math.hypot(q.u,q.v)
   if(q.count>=2&&v>=2&&v<48)tracked=true
   if(!s.visible||Math.hypot(q.x-s.body.x,q.y-s.body.y)>125)continue
   if(!q.count||q.count>2||s.t-fire<20)continue
   previous=fire
   fire=s.t
   if(fire-previous>=30&&fire-previous<66)period=.55*period+.45*(fire-previous)
  }
  if(!tracked||!exhaust)return false
  first??=s.t
  s.age=s.t-first
  s.phase=(s.t-(fire??first))%period
  s.period=period
  return true
 }
}
