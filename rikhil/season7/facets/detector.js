// Latch only on visible evidence. A fast single round, or a radial
// release with two opposing pairs, admits Aim. Dense volleys veto singles.
export function radial(body,shots){
 const rays=[]
 for(const q of shots){
   const x=q.x-body.x,y=q.y-body.y,d=Math.hypot(x,y)
   if(d>=40&&d<=155)rays.push({x:x/d,y:y/d})
 }
 const axes=[]
 for(let i=0;i<rays.length;i++)for(let j=0;j<i;j++){
   const a=rays[i],b=rays[j]
   if(a.x*b.x+a.y*b.y>-.96)continue
   if(axes.some(v=>Math.abs(a.x*v.x+a.y*v.y)<.23))return true
   axes.push(a)
 }
 return false
}
export function detector(){
 let mode,prior,dense=false
 return f=>{
   if(mode)return mode
   let body
   const shots=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides!==1||q.radius<14||q.radius>=26&&q.radius!==34)return mode='base'
     if(q.radius===34)body=q
     if(q.radius===14)shots.push(q)
   }
   if(shots.length>1)dense=true
   if(body&&shots.length>=4&&radial(body,shots))return mode='radial'
   if(!dense&&shots.length===1){
     const q=shots[0],x=f.gridX+q.x,y=f.gridY+q.y
     const d=body&&Math.hypot(q.x-body.x,q.y-body.y)
     if(d>=82&&d<=92)return mode='single'
     if(prior){
       const dt=f.tick-prior.t,speed=Math.hypot(x-prior.x,y-prior.y)/dt
       if(dt>=1&&dt<=3&&speed>=38&&speed<=46)return mode='single'
     }
     prior={t:f.tick,x,y}
   }else prior=undefined
   return 'base'
 }
}
