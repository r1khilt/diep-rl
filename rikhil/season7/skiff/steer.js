import {accel} from '../builds.js'
import {drift,scale} from './track.js'

const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const norm=Math.hypot
export const directions=Array.from({length:9},(_,k)=>{
  const dx=k%3-1,dy=Math.floor(k/3)-1,m=norm(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
export const actions=['Pilot','Dodge','Press','Dash','Flank','Feint','Swerve','Guard','Chase','Cover','Slip']
// Desired spacing, pressure, cost of crossing pellets, cost of being close
// to units, pilot trust, lateral component, time between direction changes,
// weight on maintaining a clear path between the two bodies.
export const modes=[null,
  [165,2.7,5,.45,2.3,0,0,0],
  [72,4.4,2.2,.4,.7,0,0,.4],
  [90,3.8,5.6,.3,.6,0,0,1.4],
  [210,2.7,2.1,.75,.7,2.4,0,1.6],
  [216,3.1,2.8,.55,.8,3.2,24,.3],
  [165,3.9,3.1,.15,.4,3.7,47,.7],
  [465,4,5.4,1.8,.8,1.6,48,.35],
  [40,6,.8,.08,.1,0,0,.15],
  [325,3.7,4.65,.3,1.2,0,0,2.9],
  [187,3.7,1.8,.9,.6,-2.65,0,1.1]]
export function delay(l){
  return Math.min(11,Math.max(1,Math.round(l.c.jitter?l.mean:l.c.half?(l.c.offset===2?2:4):2)))
}
// With linear drag the reach of a maintained command has a closed form.
// Freeze the pending movement for the delivery delay. Recompute on each
// next camera arrival, even between high-level policy decisions.
export function field(s,shots,edge,move,lag,prior){
  const {x,y,u,v,a,b,vx,vy}=s
  const speed=10*accel(move),m=norm(prior.dx,prior.dy)||1
  const vx0=speed*prior.dx/m,vy0=speed*prior.dy/m
  const horizon=24
  const path=[]
  for(let h=0;h<=32;h++){
    const reach=h<=lag?0:speed*(h-lag-drift[h-lag])
    const pending=h-drift[h]-reach/speed
    path.push({x:x+drift[h]*u+pending*vx0,y:y+drift[h]*v+pending*vy0,reach})
  }
  const risk=new Float64Array(9),near=new Float64Array(9),blocked=new Float64Array(9)
  const peak=new Float64Array(9)
  let tracked=0
  for(const q of shots){
    if(!q.n)continue
    const px=q.x-x,py=q.y-y
    if(px*q.u+py*q.v>=0||px*px+py*py>810**2)continue
    tracked++
    peak.fill(0)
    for(let h=lag+1;h<=32;h+=2){
      const distance=scale(q.speed,h)
      const at=path[h],dx=q.x+distance*q.u-at.x,dy=q.y+distance*q.v-at.y
      if(dx*dx+dy*dy>(at.reach+99)**2)continue
      for(let i=0;i<9;i++){
        const d=directions[i]
        const d2=(dx-d.x*at.reach)**2+(dy-d.y*at.reach)**2
        if(d2>=99**2)continue
        const danger=(1-h/53)/(1+(d2/2025)**2)
        if(danger>peak[i])peak[i]=danger
      }
    }
    for(let i=0;i<9;i++)risk[i]+=peak[i]
  }
  const tx=clip(a+vx*15,edge),ty=clip(b+vy*15,edge),p=path[horizon]
  const target=new Float64Array(9),wall=new Float64Array(9)
  for(let i=0;i<9;i++){
    const q=directions[i],X=p.x+q.x*p.reach,Y=p.y+q.y*p.reach
    const dx=tx-X,dy=ty-Y,dist=norm(dx,dy)||1
    target[i]=dist
    wall[i]=Math.max(0,Math.max(Math.abs(X),Math.abs(Y))+48-edge)/30
    for(const unit of s.units){
      const xx=unit.x+12*unit.u-X,yy=unit.y+12*unit.v-Y
      const along=(xx*dx+yy*dy)/dist,across=(yy*dx-xx*dy)/dist
      near[i]+=1/(1+(xx*xx+yy*yy)/9000)
      if(along>0&&along<dist)blocked[i]+=1/(1+across**2/2000)
    }
  }
  return {target,wall,risk,near,blocked,tracked,reach:p.reach}
}
export function steer(rule,s,f,a,old){
  const [gap,drive,avoid,units,trust,lateral,flip,cover]=rule
  const {nx,ny,t,vx,vy}=s
  const spin=flip?(Math.floor(t/flip)%2?1:-1):Math.sign(nx*vy-ny*vx||nx*old.dy-ny*old.dx||1)
  let best=-Infinity,pick
  for(const [i,d] of directions.entries()){
    const score=-drive*Math.abs(f.target[i]-gap)/Math.max(30,f.reach)
      -avoid*f.risk[i]-units*f.near[i]-cover*f.blocked[i]-f.wall[i]
      +trust*(d.x*a.dx+d.y*a.dy)+spin*lateral*(nx*d.y-ny*d.x)+.32*(old.dx*d.x+old.dy*d.y)
    if(score>best){pick=d;best=score}
  }
  return a.dx===pick.dx&&a.dy===pick.dy?a:{...a,dx:pick.dx,dy:pick.dy}
}
