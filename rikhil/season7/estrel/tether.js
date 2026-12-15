import {z} from '../builds.js'
const norm=Math.hypot
const cap=x=>Math.max(-1,Math.min(1,x))
export const inner=800*z/Math.sqrt(7),outer=800*z
export function thrust(x,y){
 const r=norm(x,y)||1
 return r<inner?[-x/r,-y/r]:r<outer?[-y/r,x/r]:[x/r,y/r]
}
// Keep a dominant unit's outgoing bearing. The same bearing can
// produce reverse thrust, an orbit or an approach depending on radius.
export function position(s,a,p,delay,period){
 if(!s.team.length||s.age>5||!a.fire||s.t<(p.start??0))return a
 const X=s.x+a.aimX*960/.9,Y=s.y+a.aimY*540/.9
 const team=s.team.map(q=>{
  const phase=(s.t+delay-(q.last??q.birth-1)+period*2)%period
  const off=Math.min(phase,period-phase)
  const rx=q.x+q.u*(delay-1),ry=q.y+q.v*(delay-1)
  const dist=norm(s.a-rx,s.b-ry)
  const score=1/((1+off)**2*(140+dist))
  return {rx,ry,dist,q,score}
 }).sort((a,b)=>b.score-a.score)
 const root=team[0],dx=X-root.rx,dy=Y-root.ry,range=norm(dx,dy)
 if(range<50)return a
 let best=0,out=a
 for(const radius of [88,238,414,610]){
  const aimX=cap((root.rx+dx*radius/range-s.x)*.9/960)
  const aimY=cap((root.ry+dy*radius/range-s.y)*.9/540)
  const ax=s.x+aimX*960/.9,ay=s.y+aimY*540/.9
  let gain=-(p.margin??.14)
  for(const {rx,ry,dist,q,score} of team){
   const x=X-rx,y=Y-ry,u=ax-rx,v=ay-ry
   const c=(x*u+y*v)/Math.max(1,norm(x,y)*norm(u,v))
   const error=Math.max(0,1-c)*(dist/46)**2
   gain-=(p.trust??3)*score/root.score*Math.min(1,error)
   const [bx,by]=thrust(x,y),[cx,cy]=thrust(u,v)
   const toward=cap((dist-p.range)/95)
   const nx=(s.a-rx)/(dist||1),ny=(s.b-ry)/(dist||1)
   const sign=Math.sign((ry-s.b)*s.nx-(rx-s.a)*s.ny)||1
   const ox=nx*toward-p.wing*s.ny*sign-q.u*(p.brake??.08)
   const oy=ny*toward+p.wing*s.nx*sign-q.v*(p.brake??.08)
   gain+=(cx-bx)*ox+(cy-by)*oy
  }
  if(gain>best){best=gain;out={...a,aimX,aimY}}
 }
 return out
}
