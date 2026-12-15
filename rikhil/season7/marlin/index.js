import {fan} from './fan.js'
import {pursue} from './pursuit.js'
import {scout} from './scout.js'
import {wake} from './wake.js'
import {pressure} from './pressure.js'
import {watch} from '../bastion/index.js'
import {z} from '../builds.js'
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,r=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/r,y:dy/r}
})
// Pass a frozen Spread Shot camera policy. The dispatch branches below
// retain the exploratory controls for exact reproduction of each screen.
export function marlin(pilot,side,p){
  if(!p)return pilot
  const seek=p?.age&&scout(),plan=p?.risk&&wake(),lag=p?.aim&&lagFilter(),track=watch(),edge=side*z/2
  const angular=p.sharp&&fan(edge)
  let tick,action,spin=0,until=-1
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(tick===f.tick)return action
    tick=f.tick
    const base=action=pilot(f),s=track(f)
    if(angular)return action=angular(f,s,p,base)
    if(p.w){
      const a=seek?seek(f,s,p,base):base
      if(!s||s.age>5||!base.fire)return action=a
      if(p.gated&&!s.sync.broken&&s.sync.step===1)return action=a
      return action=pursue(s,a,edge,p.w)
    }
    if(seek){
      const intercept=seek(f,s,p,base)
      if(!p.range||!s||s.age>5||!base.fire)return action=intercept
      return action=pressure(s,p,intercept,edge)
    }
    if(plan)return action=s&&base.fire?plan(s,p,base,edge):base
    if(p?.range&&s&&s.age<=5&&base.fire)return action=pressure(s,p,base,edge)
    if(p?.range)return base
    if(lag){
      const l=lag.observe(f)
      return action=lag.remember(l,s&&s.age<=5&&base.fire?volley(s,l,p,base,edge):base)
    }
    if(!s||s.age>3||!base.fire)return base
    const {x,y,nx,ny,d,u,v,vx,vy,units}=s
    // Merge projected minion shadows in transverse displacement space.
    // A blocker near the target shifts less when the observer sidesteps.
    let left=0,right=0,near=Infinity
    for(const q of units){
      const X=q.x-x+7*(q.u-u),Y=q.y-y+7*(q.v-v)
      const along=X*nx+Y*ny,cross=X*ny-Y*nx
      near=Math.min(near,Math.hypot(X,Y))
      if(along< -40||along>d+22||Math.abs(cross)>120)continue
      const inv=1/Math.max(.29,1-along/d)
      left=Math.max(left,(p.width-cross)*inv)
      right=Math.max(right,(p.width+cross)*inv)
    }
    if(Math.min(left,right)<=0&&near>p.close)return base
    if(tick>=until){
      const bias=(ny*x-nx*y)/edge*110+(ny*u-nx*v)*10
      spin=right+bias<left-bias?1:-1
      until=tick+p.lock
    }
    const chase=Math.min(1,(d-p.gap)/100)
    const slide=spin*p.slide+(.8*(nx*vy-ny*vx)/6)
    const X=nx*chase-ny*slide+p.trust*base.dx-.6*(x/edge)**5
    const Y=ny*chase+nx*slide+p.trust*base.dy-.6*(y/edge)**5
    let best=0
    for(const q of dirs){
      const value=q.x*X+q.y*Y
      if(value>best){best=value;action={...base,dx:q.dx,dy:q.dy}}
    }
    return action
  }
  if(pilot.sample)act.sample=()=>pilot.sample()
  return act
}

// Project both release rays together. Each target can benefit from
// overlap with a second target at a different range on the same ray.
import {lagFilter,slots} from '../drift/filter.js'
function volley(s,l,p,base,edge){
  const {c}=l
  const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?l.mean:2
  const slot=slots(l,{fixed,width:c.jitter?1.55:.78,center:1.25})[0]
  if(!slot)return base
  const {g,h}=slot,wing=g*Math.PI/12
  const {x,y,u,v,a,b,vx,vy,units}=s
  const clamp=z=>Math.min(edge,Math.max(-edge,z))
  const targets=[]
  function add(X,Y,U,V,r,w,k){
    let dx=X-x,dy=Y-y
    for(let i=0;i<2;i++){
      const t=h+k*Math.max(0,(Math.hypot(dx,dy)-106)/18)
      dx=clamp(X+t*U)-x-u*(h-1)
      dy=clamp(Y+t*V)-y-v*(h-1)
    }
    targets.push({dx,dy,r,w,phi:Math.atan2(dy,dx)})
  }
  add(a,b,vx,vy,36,1,p.lead)
  for(const q of units){
    const X=q.x-x,Y=q.y-y,U=q.u-u,V=q.v-v
    const dt=Math.min(20,Math.max(0,-(X*U+Y*V)/(U*U+V*V+1)))
    const closest=Math.hypot(X+dt*U,Y+dt*V)
    add(q.x,q.y,q.u,q.v,25,p.focus*(.28+1.4*Math.max(0,1-closest/180)),.78)
  }
  function value(phi){
    const X=Math.cos(phi),Y=Math.sin(phi)
    let score=0
    for(const {dx,dy,r,w} of targets){
      if(X*dx+Y*dy<28)continue
      const off=(Y*dx-X*dy)/r
      score+=w/(1+off**4)
    }
    return score
  }
  let best=-1,theta
  for(const q of targets)for(const sign of [1,-1]){
    const phi=q.phi+sign*wing
    const score=value(phi-wing)+(g?value(phi+wing):0)
    if(score>best){best=score;theta=phi}
  }
  return {...base,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
}
