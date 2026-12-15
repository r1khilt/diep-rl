import {Zenith,HeliosPress,game,familiar,write,modes} from './setup.js'
const rows=[]
let seed=2009300000
for(let i=0;i<3;i++)for(const mode of modes)for(const [enemy,rival] of Object.entries(familiar)){
 for(const seat of [0,1]){
   const job={seed,seat,mode,enemy},trace=[]
   const out=game(Zenith,rival,job,base=>{
     let next=0
     return f=>{
       const a=base(f)
       if(f.tick>=next){
         const host=f.entities.filter(q=>q.color===15&&!q.self)
         const b=host.find(q=>q.radius===31&&q.sides===4)
         const units=host.filter(q=>q.radius===17&&q.sides===1)
         const radii=units.map(q=>Math.round(Math.hypot(q.x,q.y)))
         trace.push([f.tick,f.healthFraction,f.gridX,f.gridY,b?.x,b?.y,a.dx,a.dy,
           units.length,Math.min(999,...radii),host.filter(q=>q.radius===9&&Math.hypot(q.x,q.y)<250).length,
           Number(!!a.fire)])
         next+=20
       }
       return a
     }
   })
   rows.push({job,out,trace})
 }
 seed++
}
write('probe',rows)
for(const k of [1,-1,0]){
 const a=rows.filter(r=>r.out[0]===k)
 console.log(k,a.length)
 for(const at of [1,3,5,8,12,16]){
   const v=a.map(r=>r.trace[at]).filter(Boolean)
   if(!v.length)continue
   const mean=f=>Math.round(100*v.reduce((s,q)=>s+f(q),0)/v.length)/100
   console.log(at*20,v.length,mean(q=>q[1]),mean(q=>q[4]==null?900:Math.hypot(q[4],q[5])),mean(q=>q[8]),mean(q=>q[9]),mean(q=>q[10]))
 }
}
