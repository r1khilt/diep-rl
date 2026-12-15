import {observeShots,associate} from '../quay/index.js'
import {z} from '../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const inner=800*z/Math.sqrt(7),outer=800*z
export const base={width:210,split:65,launchWidth:80,open:42,charge:110,deep:165,coast:9,look:9,
 lead:.87,extra:0,mass:10,dodge:1.2,screen:0,orbit:45,pulse:84,protect:0,epsilon:30,ready:0}
export function squad(build,params){
 const p={...base,...params}
 const period=Math.ceil(15*.914**build.stats[1])
 let prev,old=[],counter=0,irregular=false
 return (f,s,cmd)=>{
  const {x,y,nx,ny,t,team,rounds}=s
  const dt=prev===undefined?1:t-prev
  if(dt>1)irregular=true
  prev=t
  const pellets=f.entities.filter(o=>o.color===2&&o.radius===8&&o.sides===1)
    .map(o=>({x:x+o.x/.9,y:y+o.y/.9,r:8,friend:true,u:0,v:0,birth:t}))
  associate(pellets,old,dt);old=pellets
  observeShots(team,pellets,t,period)
  if(!team.length||s.age>8)return cmd
  const choices=[[x+cmd.aimX*960/.9,y+cmd.aimY*540/.9],[s.a,s.b]]
  const delay=irregular?4:2,targets=[]
  let any=false
  for(const q of team){
    q.sign??=(counter++%2?1:-1)
    const rx=q.x+(delay-1)*q.u,ry=q.y+(delay-1)*q.v
    const phase=(t+delay-(q.last??q.birth-1)+period*2)%period
    const due=Math.min(phase,period-phase)<=(irregular?1:p.ready)
    any||=due
    let ax=s.a,ay=s.b
    for(let it=0;it<2;it++){
      const d=Math.hypot(ax-rx,ay-ry)
      const h=delay+p.extra+p.lead*Math.max(0,(d-30-115*(1-Math.exp(-d/220)))/14.5)
      ax=s.a+h*s.vx;ay=s.b+h*s.vy
    }
    const l=(ry-s.b)*nx-(rx-s.a)*ny
    const wing=Math.abs(l)>p.split?Math.sign(l):q.sign
    const open=t<p.open
    const width=open?p.launchWidth:p.width
    const retreat=Math.min(s.d-70,(open?p.charge:p.deep)+p.orbit*Math.sin(t*2*Math.PI/p.pulse))
    const along=wing*width
    let gx=s.a+s.vx*p.look-nx*retreat-ny*along,gy=s.b+s.vy*p.look-ny*retreat+nx*along
    // Use the most recently spawned unit as a shield, then release it.
    if(t-q.birth<p.protect){
     gx=x+nx*p.screen+s.u*5;gy=y+ny*p.screen+s.v*5
    }
    let fx=gx-q.x-q.u*p.coast,fy=gy-q.y-q.v*p.coast
    for(const b of rounds){
      const dx=b.x-q.x,dy=b.y-q.y,u=b.u-q.u,v=b.v-q.v
      if(!b.known||dx*dx+dy*dy>360**2)continue
      const h=-(dx*u+dy*v)/(u*u+v*v+1)
      if(h<1||h>17)continue
      const ex=dx+h*u,ey=dy+h*v,d=Math.hypot(ex,ey)
      if(d>=55)continue
      const r=p.dodge*(55-d)*2/Math.max(d,5)
      fx-=ex*r;fy-=ey*r
    }
    const norm=Math.max(1,Math.hypot(fx,fy))
    const u=fx/norm,v=fy/norm
    choices.push([ax,ay],[rx+u*420,ry+v*420],[rx+v*230,ry-u*230],[rx-u*91,ry-v*91])
    targets.push({rx,ry,u,v,ax:ax-rx,ay:ay-ry,due})
  }
  if(any&&p.preserve)return cmd
  if(p.reverse)for(const q of targets){
    const length=Math.max(1,Math.hypot(q.ax,q.ay))
    for(const radius of [91,230,420]){
      if(q.due)choices.push([q.rx-q.ax*radius/length,q.ry-q.ay*radius/length])
      const [u,v]=radius===91?[q.u,q.v]:radius===230?[-q.v,q.u]:[-q.u,-q.v]
      choices.push([q.rx+radius*u,q.ry+radius*v])
    }
  }
  let best=-Infinity,result=cmd
  for(const sign of (p.reverse?[1,-1]:[1]))for(const [a,b] of choices){
   const aimX=clip((a-x)*.9/960),aimY=clip((b-y)*.9/540)
   let score=sign<0?-p.reverse:0
   for(const q of targets){
    const dx=x+aimX*960/.9-q.rx,dy=y+aimY*540/.9-q.ry,h=Math.max(1,Math.hypot(dx,dy))
    const direct=(dx*q.u+dy*q.v)/h
    score+=sign*(h>outer?direct:h<inner?-direct:(dx*q.v-dy*q.u)/h)
    if(q.due){
      const left=(dx*q.ay-dy*q.ax)/h,front=sign*(dx*q.ax+dy*q.ay)/h
      if(front>10)score+=p.mass*Math.min(1,390/front)/(1+(left/(p.epsilon+.035*front))**2)
    }
   }
   if(score>best){best=score;result=sign>0?{...cmd,aimX,aimY}:{...cmd,aimX,aimY,alternate:true,fire:p.dual??false}}
  }
  return result
 }
}
