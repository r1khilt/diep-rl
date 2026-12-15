// Correct Spread Shot timing only after a visible release and timing
// evidence. Short ordered jitter can coalesce up to three source frames.
// Regular delayed channels reveal their delay through the first fan.
import {shot} from '../phase/lock.js'
import {nextGroup} from '../transfer/latency/clock.js'
import {z} from '../builds.js'
const clip=(v,r=1)=>Math.min(r,Math.max(-r,v))
const launches=[0,3,6,8,11,14]
export const defaults={lead:.72,extra:0,self:.75,stack:1,guard:340,velocity:1,curve:.8,delay:6,
  shift:0,margin:0,wing:1,stale:22,drive:0,orbit:0,spin:38}

export function releaseClock(){
  const votes=new Float64Array(16)
  let previous,gap=1,offset,center
  return (t,row)=>{
    if(previous!==undefined)gap=Math.max(gap,t-previous)
    previous=t
    const pellet=shot(row)
    if(pellet){
      const phase=(t+16-launches[pellet.group])%16
      votes[phase]+=pellet.group?1:4
      if(offset===undefined||votes[phase]>votes[offset])offset=phase
      if(!pellet.group&&center===undefined&&t<12)center=t
    }
    if(offset===undefined)return
    if(gap>=4)return {offset,variable:true}
    if(gap===1&&center>=5&&center<=9&&t>=14)return {offset,variable:false}
  }
}

function link(row,prior,dt){
  for(const q of row){
    let best=(dt*(q.drone?24:39))**2,match
    for(const b of prior){
      if(b.used||b.drone!==q.drone)continue
      const e=(q.x-b.x-b.u*dt)**2+(q.y-b.y-b.v*dt)**2
      if(e<best){best=e;match=b}
    }
    if(match){
      match.used=true
      q.u=(q.x-match.x)/dt;q.v=(q.y-match.y)/dt
      q.known=true
    }
  }
}
function aim(p,s,base){
  const {t,delay,group,edge,x,y,u,v,last,row}=s
  let threat,risk=-Infinity
  for(const q of row){
    if(!q.drone)continue
    const a=q.x-x,b=q.y-y,r=Math.max(1,Math.hypot(a,b))
    const gain=p.guard-r-p.margin*(a*(q.u-u)+b*(q.v-v))/r
    if(gain>0&&gain>risk){threat=q;risk=gain}
  }
  const muzzle=65-group*4
  let ax,ay
  if(threat){
    const a=threat.x-x,b=threat.y-y,r=Math.max(1,Math.hypot(a,b))
    let h=delay
    for(let i=0;i<3;i++){
      const k=9*(1-.9**h),curve=14*(h-k)*p.curve/r
      ax=a*(1-curve)+threat.u*k*p.velocity-u*(delay-1)*p.self
      ay=b*(1-curve)+threat.v*k*p.velocity-v*(delay-1)*p.self
      h=delay+Math.max(0,(Math.hypot(ax,ay)-muzzle)/27)
    }
  }else if(last&&t-last.t<p.stale){
    ax=last.x-x;ay=last.y-y
    for(let i=0;i<2;i++){
      const h=Math.hypot(ax,ay)
      const flight=Math.max(0,(h-muzzle-115*(1-Math.exp(-h/275)))/(41*z))
      const lead=t-last.t+delay+p.extra+p.lead*flight
      ax=clip(last.x+last.u*lead,edge)-x-u*(delay-1)*p.self
      ay=clip(last.y+last.v*lead,edge)-y-v*(delay-1)*p.self
    }
  }else return base
  const spread=group*Math.PI/12*p.stack
  let sign=Math.floor((t+delay-2)/8)%2?1:-1
  const main=Math.atan2(ay,ax)
  if(p.wing&&spread){
    let value=0
    const c=Math.cos(main),s=Math.sin(main)
    for(const q of row){
      if(q===threat||!q.drone)continue
      const a=q.x-x+q.u*delay,b=q.y-y+q.v*delay
      const lateral=b*c-a*s
      const score=(Math.cos(2*spread)*(a*c+b*s)+Math.sin(2*spread)*Math.abs(lateral))/Math.max(1,Math.hypot(a,b))
      if(score>value){value=score;sign=Math.sign(lateral)||sign}
    }
  }
  const angle=main+sign*spread
  const out={...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  // Optional chase when visible drones have cleared the approach.
  const press=p.commit&&!row.some(q=>q.drone&&(q.x-x)**2+(q.y-y)**2<360**2)
  if((p.drive||p.orbit||press)&&last&&t-last.t<12){
    const dx=last.x-x,dy=last.y-y,r=Math.max(1,Math.hypot(dx,dy))
    const spin=(Math.floor(t/p.spin)%2?1:-1)*p.orbit
    const drive=press?p.commit:p.drive
    const mx=base.dx+(drive*dx-spin*dy)/r
    const my=base.dy+(drive*dy+spin*dx)/r
    const h=Math.max(.01,Math.hypot(mx,my))
    out.dx=Math.round(mx/h)||0;out.dy=Math.round(my/h)||0
  }
  return out
}

export function createLee({build,lee},side,pilot){
  if(build.tank!==42||build.stats[1]!==7||build.stats[4]!==7)throw Error('Lee requires full reload and speed Spread Shot')
  const edge=side*z/2,clock=releaseClock()
  let first,prev,last,action,prior=[],drone=-Infinity,heavy=-Infinity
  return f=>{
    if(!f?.alive)return pilot(f)
    if(prev?.tick===f.tick)return action
    const base=pilot(f),{tick,gridX:x,gridY:y}=f
    const t=tick-(first??=tick),dt=prev?tick-prev.tick:1
    const u=prev?(x-prev.x)/dt:0,v=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    const shots=[],row=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x*o.x+o.y*o.y<73**2)shots.push(o)
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)body=o
      if(o.sides===3&&o.radius===14)drone=t
      else if(o.sides===1&&o.radius===33)heavy=t
      else continue
      row.push({x:x+o.x,y:y+o.y,u:0,v:0,drone:o.sides===3})
    }
    link(row,prior,dt);prior=row
    const s=clock(t,shots)
    if(body){
      const a=x+body.x,b=y+body.y,h=last?t-last.t:Infinity
      let vx=0,vy=0
      if(h<=7){
        const k=1-.5**h
        vx=last.u+k*((a-last.x)/h-last.u)
        vy=last.v+k*((b-last.y)/h-last.v)
      }
      last={x:a,y:b,u:vx,v:vy,t}
    }
    action=base
    if(!s||!base.fire||!last)return action
    const settings=t-drone<105?lee.swarm:t-heavy<140?lee.heavy:null
    if(!settings)return action
    const p={...defaults,...settings,...(s.variable&&settings.variable)}
    const delay=s.variable?p.delay:s.offset
    if(!s.variable&&(delay<5||delay>9))return action
    const group=nextGroup(t,s.offset,delay+p.shift)
    action=aim(p,{t,delay,group,edge,x,y,u,v,last,row},base)
    return action
  }
}
