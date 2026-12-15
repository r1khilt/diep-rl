// Tabulate the Skimmer's local pattern once per speed and rotation.
// Each entry records a projectile's range, bearing and arrival tick.
// The player gets only a rounded camera. This idealized prediction
// ignores impacts and spread, so use a wider tolerance farther away.
import {z} from '../builds.js'
const clamp=(v,k=1)=>Math.min(k,Math.max(-k,v))
const cache=new Map()
function advance(rate,age){
  return z*(rate*age+29.5*9*(1-.9**age))
}
export function spray(stat,spin=1){
  const key=stat+'/'+spin
  if(cache.has(key))return cache.get(key)
  const table=[]
  const center=h=>56+advance((20+stat*3)*.5,h)
  for(let t=1;t<=94;t+=2)table.push({t,r:center(t),angle:0,main:true})
  for(let h=0;h<90;h+=3){
    const a=spin*.1*(h+1),x=center(h)
    for(let k=0;k<=18;k+=2){
      const d=34+advance((20+stat*3)*1.1,k)
      for(const side of [-1,1]){
        const u=x+side*d*Math.cos(a),v=side*d*Math.sin(a)
        table.push({t:h+k,r:Math.hypot(u,v),angle:Math.atan2(v,u),main:false})
      }
    }
  }
  cache.set(key,table)
  return table
}
const steps=21,width=.026
export function score(table,state,cfg){
  const {x,y,tx,ty,vx,vy,ux,uy,edge}=state
  const bearing=Math.atan2(ty-y,tx-x)
  const values=new Float64Array(steps)
  for(const s of table){
    const h=2+clamp(s.t*cfg.future,32)
    const a=clamp(tx+vx*h,edge)-x-ux,b=clamp(ty+vy*h,edge)-y-uy
    const r=Math.sqrt(a*a+b*b)
    const band=(s.main?61:40)+.04*r
    if(Math.abs(r-s.r)>band)continue
    const diff=Math.atan2(b,a)-bearing-s.angle
    const phi=diff-Math.round(diff/(Math.PI*2))*Math.PI*2
    if(Math.abs(phi)>.28+band/Math.max(1,r))continue
    const scale=(s.main?cfg.centerWeight:1)*(1-s.t/132)
    for(let i=0;i<steps;i++){
      const e=((r-s.r)**2+(r*(phi-width*(i-10)))**2)/band**2
      if(e<1)values[i]+=scale*(1-e)
    }
  }
  let best=-Infinity,offset=0
  for(let i=0;i<steps;i++){
    const value=values[i]-.005*(i-10)**2
    if(value>best){best=value;offset=width*(i-10)}
  }
  return {angle:bearing+offset,value:best,offset}
}
export function spiral(stat){
  const left=spray(stat,1),right=spray(stat,-1)
  return (state,cfg)=>{
    const a=score(left,state,cfg)
    const b=cfg.reverse&&score(right,state,cfg)
    if(b&&b.value>a.value)return {...b,alternate:true}
    return {...a,alternate:false}
  }
}
