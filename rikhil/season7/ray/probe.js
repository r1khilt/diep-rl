import {train,game,Strand,write} from './setup.js'
import {z} from '../builds.js'
let seed=1792700300
const rows=[]
for(let i=0;i<6;i++)for(const mode of ['center','open','clean'])for(const [enemy,actor] of Object.entries(train)){
 const trace=[],job={seed:seed++,seat:i%2,mode,enemy}
 const out=game(Strand,actor,job,(base,side)=>f=>{
   const a=base(f)
   if(f.tick%30===0){
     const b=f.entities.find(q=>q.color===15&&q.sides===4&&q.radius===31)
     const escorts=f.entities.filter(q=>q.color===15&&q.sides===1&&q.radius===17)
     trace.push([f.tick,f.healthFraction,Math.round(f.gridX),Math.round(f.gridY),b?.x,b?.y,a.dx,a.dy,escorts.length,Math.round(side*z/2)])
   }
   return a
 })
 rows.push({job,out,trace})
}
write('probe',rows)
