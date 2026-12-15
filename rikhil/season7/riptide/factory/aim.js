import {group,muzzle,rad,cruise} from '../../breakwater/fan.js'
import {z} from '../../builds.js'
const H=47,travel=Array.from({length:H+1},(_,h)=>cruise*h+295*z*(1-.9**h))
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const defaults={block:1.25,minion:.48,near:1,lead:.68,unitLead:.82,width:34,tie:.04}

// Convert an observation into possible lines for each active barrel.
// Damage interception requires overlap at the same tick, not merely a
// crossing of the two projected lines.
export function aim(s,settings,cmd){
  const {x,y,u,v,a,b,vx,vy,body,t,edge,hostile}=s,g=group[t%16]
  if(g<0)return cmd
  const p={...defaults,...settings}
  const wing=g*rad,start=muzzle[g],r=g?10:14
  const original=Math.atan2(cmd.aimY*540,cmd.aimX*960)
  const choices=[original],targets=[]
  function offer(ax,ay,width,value){
    if(ax*ax+ay*ay<35**2||value<=0)return
    targets.push({ax,ay,width,value})
    const theta=Math.atan2(ay,ax)
    choices.push(theta+wing)
    if(g)choices.push(theta-wing)
  }
  function time(d){
    let h=0
    while(h<H&&travel[h]+start<d)h++
    return h
  }
  if(body){
    let dx=a,dy=b
    for(let i=0;i<3;i++){
      const span=2+time(Math.hypot(dx,dy))*p.lead
      dx=clip(x+a+vx*span,edge)-x-u
      dy=clip(y+b+vy*span,edge)-y-v
    }
    offer(dx,dy,p.width,1)
  }
  for(const q of hostile){
    if(q.r===17){
      let dx=q.ax,dy=q.ay
      for(let i=0;i<2;i++){
        const span=2+time(Math.hypot(dx,dy))*p.unitLead
        dx=q.ax+q.u*span-u
        dy=q.ay+q.v*span-v
      }
      const near=clip((350-Math.hypot(dx,dy))/200)
      offer(dx,dy,24,p.minion*(1+p.near*near))
      continue
    }
    if(!q.age||!p.block||!q.threat)continue
    let best=q.r+r,bx,by
    for(let h=2;h<=p.horizon;h++){
      const dx=q.px[h]-u,dy=q.py[h]-v,dist=Math.hypot(dx,dy)-start-travel[h-2]
      if(dist<-r-q.r)break
      if(Math.abs(dist)<best){best=Math.abs(dist);bx=dx;by=dy}
    }
    if(bx!==undefined)offer(bx,by,Math.max(4,Math.sqrt((r+q.r)**2-best**2)),p.block*Math.min(1,q.threat))
  }
  function worth(theta){
    const ux=Math.cos(theta),uy=Math.sin(theta)
    let best=0
    for(const q of targets){
      if(ux*q.ax+uy*q.ay<23)continue
      const err=(ux*q.ay-uy*q.ax)/q.width
      best=Math.max(best,q.value/(1+err*err))
    }
    return best
  }
  let high=-Infinity,pick
  for(const angle of choices){
    const score=worth(angle+wing)+(g?worth(angle-wing):0)+(angle===original?p.tie:0)
    if(score>high){high=score;pick=angle}
  }
  if(pick===original)return cmd
  // Nudge the cursor to compensate for translating one camera tick.
  const width=525
  return {...cmd,aimX:clip((width*Math.cos(pick)+u)/960),aimY:clip((width*Math.sin(pick)+v)/540)}
}
