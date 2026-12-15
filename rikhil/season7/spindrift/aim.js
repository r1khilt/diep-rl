import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'
// Prioritize high-probability release groups and allow both halves
// of each group to propose a bearing near the prior's own command.
export function aim(side){
 const lag=lagFilter(),edge=side*z/2
 const cap=x=>Math.max(-edge,Math.min(edge,x))
 let prev
 return (f,a,p)=>{
  const l=lag.observe(f),done=q=>lag.remember(l,q)
  const q=f.entities.find(b=>!b.self&&b.color===15&&b.sides===1&&b.radius===34)
  if(!q)return done(a)
  const x=q.x+f.gridX,y=q.y+f.gridY,t=f.tick,dt=t-prev?.t
  const k=dt<=7?.48**dt:0
  const u=k?prev.u*k+(1-k)*(x-prev.x)/dt:0,v=k?prev.v*k+(1-k)*(y-prev.y)/dt:0
  prev={x,y,t,u,v}
  if(!p||!a.fire)return done(a)
  const raw=Math.atan2(a.aimY*540,a.aimX*960),d=Math.hypot(q.x,q.y)
  const groups=slots(l,{sharp:p.sharp??1,center:1.6}).slice(0,4)
  if(!groups.length)return done(a)
  const candidates=[]
  for(const {h,g,weight} of groups){
   const eta=h+Math.max(0,d-145)*p.lead/15.5
   const tx=cap(x+u*eta)-f.gridX-l.ux*(h-1),ty=cap(y+v*eta)-f.gridY-l.uy*(h-1)
   const theta=Math.atan2(ty,tx)
   for(const sign of [-1,1])candidates.push({angle:theta+sign*g*Math.PI/12,w:weight*(g?1:.5)})
  }
  let best=-Infinity,phi
  for(const angle of [raw,...candidates.map(c=>c.angle)]){
   let score=(p.trust??.1)*groups[0].weight*Math.cos(angle-raw)
   for(const c of candidates)score+=c.w*Math.exp((Math.cos(angle-c.angle)-1)*(d/(54+.06*d))**2)
   if(score>best){best=score;phi=angle}
  }
  return done({...a,aimX:.55*Math.cos(phi),aimY:.55*960/540*Math.sin(phi)})
 }
}
