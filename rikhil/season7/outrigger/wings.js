// In Orbitals coordinates a candidate is the near wing relative to line.
// The actual command adds tilt. The other wing lies another tilt beyond it.
import {H,muzzle,travel} from '../breakwater/fan.js'
import {utility} from '../intercept/index.js'
import {clip} from '../intercept/network.js'
import {treatment} from '../orbitals/network.js'

const offsets=[0,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80]
export function contacts(s,geo,angle,foes,p,both,paid,arc=travel){
  const {g,h,r,line,tilt}=geo
  const power=g?.6:1,radius=g?10:14
  const a=line+angle,b=a+2*tilt
  const x=Math.cos(a),y=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
  let first=power,second=both&&g?power:0,save=0
  paid.fill(0)
  // Advance both rays in time order. The same forecast enemy cannot pay
  // twice for a collision even when its disc touches both rays at once.
  for(let k=2;k<=Math.min(h,H)&&(first>0||second>0);k++){
    const d=muzzle[g]+arc[k-2]
    if(d>r-25)break
    for(let i=0;i<foes.length;i++){
      const q=foes[i]
      if(q.start>k||q.bank[k]<=paid[i])continue
      const dx=q.x[k]-s.ux,dy=q.y[k]-s.uy,limit=(q.r+radius+2)**2
      if(first>0&&(dx-x*d)**2+(dy-y*d)**2<=limit){
        const cost=Math.min(first,q.bank[k]-paid[i],p.rate*power*q.power)
        paid[i]+=cost;first-=cost;save+=cost*q.threat
      }
      if(second>0&&q.bank[k]>paid[i]&&(dx-u*d)**2+(dy-v*d)**2<=limit){
        const cost=Math.min(second,q.bank[k]-paid[i],p.rate*power*q.power)
        paid[i]+=cost;second-=cost;save+=cost*q.threat
      }
    }
  }
  return {first,second,save,power}
}

export function dualPlan(s,geo,policy,foes,p,arc){
  const paid=new Float64Array(foes.length)
  function score(angle){
    if(Math.abs(angle)>.59)return -1
    const {first,second,save,power}=contacts(s,geo,angle,foes,p,true,paid,arc)
    const distribution=policy(treatment(geo,angle))
    const hit=(a,left)=>utility(geo,distribution,a)*(1-p.block*(1-left/power))
    const opposite=angle+2*geo.tilt
    // The transverse residual model is meaningful only in front.
    return hit(angle,first)+(geo.g&&Math.cos(opposite)>0?hit(opposite,second):0)+p.protect*save/power
  }
  let best=score(geo.base)+p.tie,pick=geo.base
  for(const offset of offsets){
    const angle=clip(offset/geo.r,.32),value=score(angle)
    if(value>best){best=value;pick=angle}
  }
  return pick
}

export function discount(near,foes,paid,couple){
  for(let i=0;i<foes.length;i++){
    if(!paid[i])continue
    const q=foes[i],share=couple*paid[i]/q.power
    for(let j=0;j<9;j++)near.scores[j]-=share*q.risks[j]
    near.pressure-=share*q.threat
  }
}
