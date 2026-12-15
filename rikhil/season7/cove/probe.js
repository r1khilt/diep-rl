import {game} from '../lagoon/game.js'
import {School,Champion,One,Two,schedule,save} from './setup.js'
const bench={School,Champion},rows=[]
for(const q of schedule(1796500000,3,['center','open','sampled','burst'],bench)){
  const results=[One,Two].map(p=>{
    const trace=[]
    let hp=1
    const g=game(p,bench[q.enemy],q,base=>f=>{
      const a=base(f)
      if(!f?.alive)return a
      const body=f.entities.find(o=>o.color===15&&o.radius===31&&o.sides===4)
      const team=f.entities.filter(o=>o.color===15&&o.radius===17&&o.sides===1)
      if(body&&(f.tick%24===0||hp>f.healthFraction+.02)){
        const d=Math.max(1,Math.hypot(body.x,body.y)),nx=body.x/d,ny=body.y/d
        let close=1000,ahead=0,side=0
        for(const o of team){
          close=Math.min(close,Math.hypot(o.x,o.y))
          ahead+=o.x*nx+o.y*ny
          side+=o.y*nx-o.x*ny
        }
        const avg=v=>Math.round(v/Math.max(1,team.length))
        trace.push([f.tick,f.healthFraction,Math.round(d),team.length,Math.round(close),
          avg(ahead),avg(side),Math.sign(nx*a.dx+ny*a.dy),Math.sign(nx*a.dy-ny*a.dx)])
      }
      hp=f.healthFraction
      return a
    })
    return [g,trace]
  })
  rows.push([q,results])
}
save('probe',rows)
console.log(rows.length)
