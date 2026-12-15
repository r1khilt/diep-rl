import {lagFilter} from '../drift/filter.js'
import {shot} from '../phase/lock.js'
const clip=x=>Math.min(1,Math.max(-1,x))
export function release(f,ux,uy){
 const row=[]
 for(const o of f.entities)if(!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)){
   const x=o.x+ux,y=o.y+uy
   if(x*x+y*y<71**2)row.push({x,y,radius:o.radius})
 }
 return shot(row)
}
export function clock(){
 const lag=lagFilter()
 let n=0,single=0,two=0,mid=0,wide=0,peak=0,prior=0
 const observe=f=>{
  const s=lag.observe(f),{dt,c}=s
  if(dt){
    n++
    if(dt===1)single++
    if(dt===2)two++
    if(dt>=3&&dt<=4)mid++
    if(dt>4)wide++
    peak=Math.max(peak,dt)
  }
  const m=Math.max(1,n)
  const context=[clip((dt-2)/3),+(dt===1),+(dt===2),clip((prior-2)/3),
   single/m,two/m,mid/m,clip(wide*6/m),clip(peak/8),clip((c.offset-5)/5),
   +(c.offset===2),+(c.offset===4),+(c.offset===6),clip(Math.log1p(n)/5)]
  prior=dt
  return {...s,context,half:n>=8&&two===n,irregular:n>=8&&peak>=3,peak}
 }
 return {observe,remember:lag.remember}
}
