import {training,Summit,game} from './arena.js'
for(const [id,seed,seat] of [['Formation',920000003,0],['Formation',920000004,0],['Formation',920000009,0],['Citadel',920000002,1],['Citadel',920000003,1]]){
 let last=1
 const r=game({player:Summit,rival:training[id],enemy:id,seat,seed,condition:'open',limit:1500},(f,a)=>{
   const t=f.tick,b=f.entities.find(o=>o.color===15&&o.sides===4&&o.radius===31),m=f.entities.filter(o=>o.color===15&&o.sides===1&&o.radius===17)
   if(t%25===0||f.healthFraction<last-.02){
     const near=m.map(o=>Math.round(Math.hypot(o.x,o.y))).sort((x,y)=>x-y)
     console.log(t,f.healthFraction,[f.gridX,f.gridY],[a.dx,a.dy],b?[b.x,b.y]:null,...near)
     last=f.healthFraction
   }
 })
 console.log(id,seed,r.hp)
}
