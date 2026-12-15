import {flight} from '../ballast/index.js'
import {calibrator} from '../phase/lock.js'
import {z} from '../builds.js'

// Recursively regress transverse displacement per tick against features
// measured at release. Forget old examples as the opponent changes tactics.
export function regression(n){
 const p=Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>i===j?.06:0))
 const w=new Float64Array(n),v=new Float64Array(n)
 w[0]=.65
 const dot=(a,b)=>a.reduce((s,q,i)=>s+q*b[i],0)
 const predict=x=>dot(x,w)
 const train=(x,y)=>{
   const residual=y-predict(x)
   for(let i=0;i<n;i++)v[i]=dot(p[i],x)
   const denom=.992+dot(v,x)
   for(let i=0;i<n;i++){
     w[i]+=v[i]*residual/denom
     for(let j=0;j<n;j++)p[i][j]=(p[i][j]-v[i]*v[j]/denom)/.992
   }
 }
 return {train,predict}
}
export function learner(side){
 const edge=side*z/2,clock=calibrator(),fit=regression(7),queue=new Map()
 let old,first,prior
 return (f,a,option)=>{
   const x=f.gridX,y=f.gridY,t=f.tick-(first??=f.tick)
   const ux=old?x-old.x:0,uy=old?y-old.y:0
   old={x,y}
   const pellets=[]
   for(const q of f.entities)if(!q.self&&q.color===2&&(q.radius===10||q.radius===14)&&q.sides===1&&
     Math.hypot(q.x+ux,q.y+uy)<71)pellets.push({x:q.x+ux,y:q.y+uy,radius:q.radius})
   const c=clock.observe(t,pellets),g=c.times.indexOf((t+2-c.offset+c.period)%c.period)
   const b=f.entities.find(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===34)
   const due=queue.get(t)
   queue.delete(t)
   if(!b)return a
   const bx=x+b.x,by=y+b.y
   if(due)for(const s of due){
     const target=(s.nx*(by-s.by)-s.ny*(bx-s.bx))/s.h
     if(Math.abs(target)<10)fit.train(s.features,target)
   }
   const ok=prior?.t===t-1
   const vx=ok?bx-prior.bx:0,vy=ok?by-prior.by:0
   const du=ok?vx-prior.vx:0,dv=ok?vy-prior.vy:0
   const sx=ok?.89*prior.sx+.11*vx:0,sy=ok?.89*prior.sy+.11*vy:0
   prior={t,bx,by,vx,vy,sx,sy}
   if(!ok||g<0||!a.fire||c.points<4)return a
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   const cross=(u,v)=>nx*v-ny*u
   const h=Math.max(2,Math.round(1+flight(d,5)))
   const transverse=cross(vx,vy)
   const features=[transverse,cross(du,dv),cross(sx,sy),cross(ux,uy),
    cross(bx,by)/edge,transverse*(h-25)/20,1]
   if(!queue.has(t+h))queue.set(t+h,[])
   queue.get(t+h).push({features,nx,ny,bx,by,h})
   if(option===0)return a
   const learned=Math.min(7,Math.max(-7,fit.predict(features)))
   const lead=option===1?.65*transverse:option===2?learned:option===3?.5*(learned+transverse):0
   const forward=Math.max(50,d+.65*h*(nx*vx+ny*vy)-nx*ux-ny*uy)
   const theta=Math.atan2(ny,nx)+Math.atan2(h*lead-cross(ux,uy),forward)
   const base=Math.atan2(a.aimY*540,a.aimX*960)
   const sign=Math.sin(base-theta)>=0?1:-1
   let angle=theta+sign*g*Math.PI/12
   angle+=Math.asin(Math.max(-1,Math.min(1,(uy*Math.cos(angle)-ux*Math.sin(angle))/528)))
   return {...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
 }
}
