// Corral: synchronize one or two drone waves around an opponent's flank.
// Every quantity is derived from the delivered camera and the equipped build.
import {z,build as legal} from '../builds.js'
import {converge} from './impact.js'
import {shadow} from './shadow.js'
import {createOracle} from '../oracle/index.js'
import {createFlock} from '../flock/index.js'
const k=1/.9,clip=(v,r=1)=>Math.min(r,Math.max(-r,v))
export const defaults={gap:810,orbit:1.5,swap:43,margin:19,avoid:7,vision:1.6,center:.4,
  depth:470,arc:1.09,pack:165,count:7,due:142,commit:55,release:140,hold:0,
  lead:7,anticipate:.7,brake:9,pace:14.5,coast:35,route:0,drift:0,reel:0,twist:0,high:605,follow:8,damp:7,followX:.5,weave:.9,switch:29,mix:.75,lift:3}
export function tracks(){
  let old=[],last,target,origin
  return f=>{
    const t=f.tick-(origin??=f.tick),x=f.gridX*k,y=f.gridY*k
    const dt=last?t-last.t:1,u=last?(x-last.x)/dt:0,v=last?(y-last.y)/dt:0
    last={x,y,t}
    const team=[],shots=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      const q={x:x+o.x*k,y:y+o.y*k,u:0,v:0,birth:t}
      if(o.color===2&&o.sides===3&&o.radius===13){
        let cost=(dt*29)**2,match
        for(const b of old){
          if(b.used)continue
          const e=(q.x-b.x-b.u*dt)**2+(q.y-b.y-b.v*dt)**2
          if(e<cost){cost=e;match=b}
        }
        if(match){
          match.used=true;q.u=(q.x-match.x)/dt;q.v=(q.y-match.y)/dt
          q.known=true;q.birth=match.birth
        }
        team.push(q)
      }
      if(o.color===15&&o.sides===1){
        if(o.radius===31)body=q
        if(o.radius===9||o.radius===13)shots.push(q)
      }
    }
    old=team
    if(body){
      const h=target?t-target.birth:120
      if(h<=8){
        const w=1-.5**h
        body.u=target.u+w*((body.x-target.x)/h-target.u)
        body.v=target.v+w*((body.y-target.y)/h-target.v)
      }
      target=body
    }
    if(!target)return
    const age=t-target.birth,a=target.x+target.u*Math.min(12,age),b=target.y+target.v*Math.min(12,age)
    const d=Math.max(1,Math.hypot(x-a,y-b)),nx=(x-a)/d,ny=(y-b)/d
    return {x,y,u,v,a,b,vx:target.u,vy:target.v,age,t,dt,d,nx,ny,team,shots}
  }
}
function center(team){
  let x=0,y=0,u=0,v=0
  for(const q of team){x+=q.x;y+=q.y;u+=q.u;v+=q.v}
  const n=Math.max(1,team.length)
  return {x:x/n,y:y/n,u:u/n,v:v/n}
}
// Pick a visible area outside the incoming lane. Prefer a long approach
// with room behind it for braking, or choose the side with fewer shots.
export function staging(s,p,edge,sign){
  let best=-Infinity,pick
  for(const wing of sign?[sign]:[-1,1]){
    const angle=Math.atan2(s.ny,s.nx)+p.arc*wing
    const a=s.a+Math.cos(angle)*p.depth+s.vx*9
    const b=s.b+Math.sin(angle)*p.depth+s.vy*9
    const room=edge-Math.max(Math.abs(a),Math.abs(b))
    let score=clip(room,170)/70-Math.hypot(a-s.x,b-s.y)/420
    score-=Math.max(0,Math.abs(b-s.y)-500,Math.abs(a-s.x)-900)/65
    for(const q of s.shots)score-=24000/(24000+(q.x-a)**2+(q.y-b)**2)
    if(score>best){pick={x:clip(a,edge),y:clip(b,edge),sign:wing};best=score}
  }
  return pick
}
export function createCorral({build,corral,oracle},side,trace){
  legal(build.tank,build.stats)
  if(build.tank!==12)throw Error('Corral requires Overlord')
  const p={...defaults,...corral},edge=side*z/2,look=tracks()
  const {gap,orbit,swap,margin,avoid,vision,center:centering}=p
  const base={gap,orbit,swap,margin,avoid,vision,center:centering,drive:3,gather:0,horizon:24}
  const walk=oracle?createOracle({build,oracle},side):createFlock({build,flock:{base,wall:base,swarm:base}},side)
  const skirt=shadow(p,edge)
  let previous,action,turn,mark=0,until=-1,armed=false
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===previous)return action
    previous=f.tick
    const ordinary=walk(f),s=look(f)
    if(!s||s.age>p.coast)return action=ordinary
    if(p.window){
      const {start=0,length=0,minimum=0}=p.window
      const active=s.t>=start&&(!length||Math.floor((s.t-start)/length)%2===0)
      if(!active||f.healthFraction<minimum)return action=ordinary
    }
    if(p.impact)return action=converge(s,p.impact,ordinary,edge)
    const move=p.route?skirt(s,ordinary):ordinary
    const {x,y,a,b,vx,vy,t,d,team}=s
    if(t>until&&armed){turn=undefined;mark=t;armed=false}
    const c=center(team)
    const rally=staging(s,p,edge,turn)
    turn=rally.sign
    let ready=0,near=0,min=Infinity
    for(const q of team){
      const h=Math.hypot(a-q.x,b-q.y)
      if(h<min)min=h
      if(h<200)near++
      if((q.x-rally.x)**2+(q.y-rally.y)**2<p.pack**2)ready++
    }
    if(!armed&&((ready>=p.count&&t>=p.hold)||t-mark>=p.due&&team.length>=3||near>=3||d<p.release||!p.count)){
      armed=true
      until=t+p.commit
      trace?.({t,ready,size:team.length})
    }
    if(p.fallbackNear&&s.d<p.fallbackNear&&!armed)return action=ordinary
    let ax,ay,repel=false
    if(!armed){
      const brake=Math.min(p.brake,Math.max(0,(team.length-1)*3))
      ax=rally.x-(c.u-vx)*brake
      ay=rally.y-(c.v-vy)*brake
    }else{
      const distance=Math.min(min+45,Math.hypot(a-c.x,b-c.y))
      const lead=p.lead+p.anticipate*distance/p.pace
      ax=clip(a+vx*lead,edge);ay=clip(b+vy*lead,edge)
      if(p.drift&&team.length){
        const direction=Math.atan2(ay-c.y,ax-c.x)
        const dx=Math.cos(direction),dy=Math.sin(direction)
        const side=((c.v-vy)*dx-(c.u-vx)*dy)*p.drift
        ax+=side*dy;ay-=side*dx
      }
      if(p.extend&&min>75&&team.length){
        const angle=Math.atan2(ay-c.y,ax-c.x)
        ax+=p.extend*Math.cos(angle)
        ay+=p.extend*Math.sin(angle)
      }
      if(p.twist&&min>135&&team.length>1){
        const angle=Math.atan2(ay-c.y,ax-c.x)+Math.PI/2
        const offset=p.twist*(Math.floor(t/6)%2?1:-1)
        ax+=offset*Math.cos(angle);ay+=offset*Math.sin(angle)
      }
      if(p.reel&&team.length>=3&&min>p.reel){
        ax=2*c.x-ax;ay=2*c.y-ay
        repel=true
      }
    }
    const aimX=clip((ax-x)/(960*k)),aimY=clip((ay-y)/(540*k))
    return action={dx:move.dx,dy:move.dy,aimX,aimY,fire:!repel,alternate:repel}
  }
}
