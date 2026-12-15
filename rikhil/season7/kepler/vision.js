// The live and offline paths call the same history encoder. No actions,
// teacher coordinates, identity, or latency settings enter this module.
import {z} from '../builds.js'
export const horizons=[4,8,12,16,20,24,28,32,40,48,56,68,80]
export const past=[2,4,8,16,28],capacity=8,token=10,dim=16+5*past.length
export const width=dim+capacity*token,unroll=32
export const odd=[2,4,6,8,10,...past.flatMap((_,i)=>[17+5*i,19+5*i]),
  ...Array.from({length:capacity},(_,i)=>[dim+token*i+2,dim+token*i+4]).flat()]
const clip=(x,b=2)=>Math.max(-b,Math.min(b,x))
export const camera=f=>[f.tick,f.gridX,f.gridY,f.healthFraction,f.entities
  .filter(o=>!o.self&&(o.color===15||o.color===2)).map(o=>[o.x,o.y,o.radius,o.sides,+(o.color===15)])]

// Prefer the closest disks to the target on each team, then fill extra
// slots by distance. A nearest compatible predecessor estimates motion.
// Association is heuristic, uses only the preceding visible frame and
// drops large displacements instead of extrapolating a dubious match.
function objects(row,prior,a,b,nx,ny,out){
  const [t,x,y,,items]=row
  const dt=t-prior?.[0],hostile=[],ours=[]
  for(const o of items){
    const [u,v,r,s,h]=o
    if(h&&s===1&&r===34)continue
    const dx=x+u-a,dy=y+v-b,d=dx*dx+dy*dy
    if(d>530*530)continue
    const q=h?hostile:ours
    let j=q.length
    while(j&&q[j-1].d>d)j--
    if(j<capacity){
      q.splice(j,0,{o,d,dx,dy})
      if(q.length>capacity)q.pop()
    }
  }
  const take=Math.max(Math.min(4,ours.length),capacity-hostile.length)
  const list=ours.slice(0,take).concat(hostile.slice(0,capacity-Math.min(take,ours.length)))
  for(const {o:[u,v,r,s,h],d,dx,dy} of list){
    let pu=0,pv=0,found=0,dist=(dt*43)**2
    if(dt>0&&dt<=4)for(const p of prior[4]){
      if(r!==p[2]||s!==p[3]||h!==p[4])continue
      const du=(x+u)-(prior[1]+p[0]),dv=(y+v)-(prior[2]+p[1]),d2=du*du+dv*dv
      if(d2<dist){
        dist=d2;pu=du/dt;pv=dv/dt;found=1
      }
    }
    out.push(1,(dx*nx+dy*ny)/260,(dy*nx-dx*ny)/260,
      (pu*nx+pv*ny)/26,(pv*nx-pu*ny)/26,found,h*2-1,r/20,+((s!==1)),Math.sqrt(d)/370)
  }
  while(out.length<width)out.push(0)
}
export function observe(side){
  if(!Number.isFinite(side)||side<=0)throw Error('Invalid camera side')
  const edge=z*side/2
  const cache=new Map()
  let prior,seen,serial=0
  return row=>{
    const [t,x,y,health,items]=row
    if(!Number.isSafeInteger(t)||prior&&t<=prior[0])throw Error('Expected increasing camera ticks')
    const before=prior
    prior=row
    for(const k of cache.keys()){
      if(k>=t-32)break
      cache.delete(k)
    }
    const body=items.find(o=>o[4]&&o[2]===34&&o[3]===1)
    if(body){
      if(!seen||t-seen.t>18)serial=0
      seen={a:x+body[0],b:y+body[1],t}
    }
    cache.set(t,{x,y,seen:body?seen:null})
    if(!seen||t-seen.t>18){serial=0;return}
    const {a,b}=seen,age=t-seen.t,dx=a-x,dy=b-y,d=Math.hypot(dx,dy)
    if(d<1){serial=0;return}
    const nx=dx/d,ny=dy/d,axis=(u,v)=>[u*nx+v*ny,v*nx-u*ny]
    const wall=(u,v)=>axis(clip(u/edge,1)**5,clip(v/edge,1)**5)
    const X=[d/620,...axis(a/edge,b/edge),...wall(a,b),...wall(x,y),
      ...axis((x-(before?.[1]??x))/16,(y-(before?.[2]??y))/16),
      ...axis(nx**3,ny**3),edge/900,health,age/18,+(age===0),before?(t-before[0])/4:0]
    for(const lag of past){
      const q=cache.get(seen.t-lag)
      if(q?.seen){
        const u=(a-q.seen.a)/(8*lag),v=(b-q.seen.b)/(8*lag)
        X.push(...axis(u,v),...axis((x-q.x)/(8*(lag+age)),(y-q.y)/(8*(lag+age))),1)
      }else X.push(0,0,0,0,0)
    }
    objects(row,before,a,b,nx,ny,X)
    for(let i=0;i<X.length;i++)X[i]=clip(X[i])
    return {X,t,a,b,nx,ny,d,age,reset:serial++%unroll===0}
  }
}
