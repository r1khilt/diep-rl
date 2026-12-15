// Estimate a local pressure map entirely from delivered camera frames.
import {forecast} from './forecast.js'
import {aim} from './aim.js'
import {dirs} from '../../breakwater/plan.js'
import {z,accel} from '../../builds.js'

const H=24
const coast=Array.from({length:H+1},(_,t)=>9*(1-.9**t))
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const norm=(x,y)=>Math.sqrt(x*x+y*y)||1
const base={gap:80,rush:1,orbit:0,turn:18,cut:.5,repel:0,avoid:1,wall:0,body:1,off:1,horizon:18,slack:2}

function link(row,old){
  for(const q of row){
    let best=q.r===17?18**2:39**2,prev
    for(const p of old){
      if(p.used||q.r!==p.r||q.friend!==p.friend)continue
      const cost=(p.x+p.u-q.x)**2+(p.y+p.v-q.y)**2
      if(cost<best){prev=p;best=cost}
    }
    if(!prev)continue
    prev.used=true
    q.u=q.x-prev.x;q.v=q.y-prev.y
    q.age=prev.age+1
  }
}

function project(row,f){
  for(const q of row){
    const velocity=norm(q.u,q.v)
    const k=q.r===17?1:(q.friend?41:32.8)*z/velocity
    q.ax=q.x-f.gridX;q.ay=q.y-f.gridY
    q.px=[];q.py=[]
    for(let h=0;h<=H;h++){
      const step=coast[h]+k*(h-coast[h])
      q.px[h]=q.ax+q.u*step
      q.py[h]=q.ay+q.v*step
    }
  }
}

function plan(s,p,cmd){
  const {x,y,u,v,a,b,vx,vy,body,t,edge,speed,hostile,ours}=s
  const d=norm(a,b),nx=a/d,ny=b/d,drive=body?clip((d-p.gap)/100)*p.rush:p.off
  const spin=Math.floor(t/p.turn)%2?1:-1
  let mx=nx*drive-p.orbit*spin*ny+p.cut*vx/8-p.wall*(x/edge)**3
  let my=ny*drive+p.orbit*spin*nx+p.cut*vy/8-p.wall*(y/edge)**3
  const risk=new Float64Array(9),worst=new Float64Array(9)
  for(const q of hostile){
    if(!q.age)continue
    const unit=q.r===17
    if(unit){
      const dist=norm(q.ax,q.ay)
      const amount=p.repel*Math.max(0,1-dist/340)/dist
      mx-=q.ax*amount;my-=q.ay*amount
    }else if(q.ax*q.u+q.ay*q.v>0)continue
    if(q.ax*q.ax+q.ay*q.ay>500**2)continue
    worst.fill(0)
    q.threat=0
    const R=(34+q.r+p.slack)**2
    for(let h=1;h<=p.horizon;h++){
      const ax=q.px[h]-u*coast[h],ay=q.py[h]-v*coast[h]
      if(!unit&&ours.some(r=>r.age&&(r.px[h]-q.px[h])**2+(r.py[h]-q.py[h])**2<(q.r+r.r)**2))break
      const step=h>2?speed*(h-2-coast[h-2]):0
      if(ax*ax+ay*ay>(90+step)**2)continue
      for(let j=0;j<dirs.length;j++){
        const dx=ax-step*dirs[j].x,dy=ay-step*dirs[j].y
        const r=(dx*dx+dy*dy)/R
        if(r>=2)continue
        worst[j]=Math.max(worst[j],(1-h/30)*(2-r)/(r+.25))
      }
    }
    for(let j=0;j<dirs.length;j++){
      risk[j]+=worst[j]*(unit?p.body:p.avoid)
      q.threat+=worst[j]/9
    }
  }
  let best=-Infinity,pick
  for(let i=0;i<dirs.length;i++){
    const dir=dirs[i],score=mx*dir.x+my*dir.y-risk[i]
    if(score>best){best=score;pick=dir}
  }
  return {...cmd,dx:pick.dx,dy:pick.dy}
}

export function createFactory(weights,side,pilot){
  if(!weights.riptide?.factory)return pilot
  const p={...base,...weights.riptide.factory}
  if(!Number.isInteger(p.horizon)||p.horizon<1||p.horizon>H)throw RangeError('Invalid Factory lookahead')
  const edge=side*z/2,speed=10*accel(weights.build.stats[0])
  let first,last,prior=[],action,tracking=false,gap=false,sync=false,target,known,round=false,gate,flanked=false
  return f=>{
    if(!f?.alive)return pilot(f)
    const {tick,gridX:x,gridY:y}=f
    if(tick===last?.tick)return action
    action=pilot(f)
    const t=tick-(first??=tick)
    if(last&&tick-last.tick!==1)gap=true
    const u=last?x-last.x:0,v=last?y-last.y:0
    last={tick,x,y}
    if(gap)return action
    if(t===2)sync=f.entities.some(o=>!o.self&&o.color===2&&o.sides===1&&o.radius===14&&o.x**2+o.y**2<73**2)
    if(!sync)return action
    const row=[],hostile=[],ours=[],units=[]
    let body
    for(const o of f.entities){
      if(o.self||o.color!==15&&o.color!==2)continue
      const friend=o.color===2,r=o.radius
      if(!friend&&o.sides===4&&r===31)body=o
      if(o.sides!==1)continue
      if(!friend&&r===34)round=true
      if(friend?r!==14&&r!==10:r!==17&&r!==9)continue
      const q={x:x+o.x,y:y+o.y,u:0,v:0,r,friend,age:0}
      row.push(q)
      if(friend)ours.push(q)
      else hostile.push(q)
      if(r===17)units.push(q)
    }
    if(round)return action
    link(row,prior);prior=row
    if(body){
      gate=null
      const {vx=0,vy=0}=target||{}
      const dt=t-target?.t
      target={x:x+body.x,y:y+body.y,t,
        vx:dt===1 ? .6*vx+.4*(x+body.x-target.x) : 0,
        vy:dt===1 ? .6*vy+.4*(y+body.y-target.y) : 0}
    }
    // A red square and a round minion identify the Factory. Offscreen,
    // wait for a slow, persistent minion and the smaller pellet together.
    // Near the opening, a wide minion flank or rapid lateral movement
    // signals a spreading attack. Commit once, otherwise keep Jetty.
    if(p.flank&&!flanked){
      if(t>p.flank.until)return action
      for(const q of units){
        const a=q.x-x,b=q.y-y,d=norm(a,b)
        const side=body&&Math.abs(body.x*b-body.y*a)/norm(body.x,body.y)
        const cross=Math.abs(a*q.v-b*q.u)/d
        if(body&&side>p.flank.width||q.age&&d>360&&cross>p.flank.speed)flanked=true
      }
      if(!flanked)return action
    }
    if(!tracking){
      const mobile=units.find(q=>q.age>=2&&norm(q.u,q.v)<15)
      if(body&&units.length||mobile&&hostile.some(q=>q.r===9))tracking=true
      if(mobile)known={x:mobile.x,y:mobile.y}
    }
    if(!tracking||!units.length||!action.fire)return action
    if(!target&&!known)return action
    const ref=target||known,vx=target?.vx||0,vy=target?.vy||0
    const dt=target?Math.min(18,t-target.t):0
    let a=clip(ref.x+dt*vx,edge)-x,b=clip(ref.y+dt*vy,edge)-y
    if(!body&&t-(target?.t??-999)>20){
      const q=units.reduce((a,b)=>a.age<b.age?a:b)
      a=q.x-x;b=q.y-y
    }
    // When the camera loses the square vertically, closing in that axis
    // alone is faster than heading toward the nearest visible minion.
    if(p.seek){
      if(!body){
        if(!gate){
          const q=target||known
          const dx=q.x-x,dy=q.y-y
          gate=Math.abs(dy)>300&&Math.abs(dx)<935?{x:0,y:Math.sign(dy)}:{x:Math.sign(dx),y:0}
        }
        if(Math.max(Math.abs(x+gate.x*120),Math.abs(y+gate.y*120))<=edge+40){
          a+=p.seek*gate.x;b+=p.seek*gate.y
        }
      }else if(Math.abs(b)>p.limit){
        b+=Math.sign(b)*p.seek*.45
      }
    }
    project(row,f)
    const state={x,y,u,v,a,b,vx,vy,body,t,edge,speed,hostile,ours}
    action=plan(state,p,action)
    if(p.forecast)action=forecast(state,p.forecast,action)
    if(p.aim)action=aim(state,{...p.aim,horizon:p.horizon},action)
    return action
  }
}
