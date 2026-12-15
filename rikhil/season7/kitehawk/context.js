import {pressure} from '../pincer/features.js'
import {z} from '../builds.js'
import {watch} from '../pincer/index.js'

// Delivered observations alone determine when and how to hand control
// over to a specialist. Every arm shares the actions prior to handoff.
export function vector(s,f,edge){
 const {x,y,nx,ny,u,v,vx,vy,team,rounds}=s
 const extra=[]
 for(const q of team.slice(0,2)){
   const dx=q.x-x,dy=q.y-y
   extra.push(dx*nx+dy*ny,dx*ny-dy*nx,q.u*nx+q.v*ny,q.u*ny-q.v*nx)
 }
 while(extra.length<8)extra.push(0)
 const fronts=[0,0,0],threats=[0,0,0]
 let center=0
 for(const b of rounds){
   const dx=b.x-x,dy=b.y-y,rx=b.u-u,ry=b.v-v
   if(!b.known)continue
   const dt=-(dx*rx+dy*ry)/(rx*rx+ry*ry+1)
   if(dt<0||dt>32)continue
   const offset=(dx+dt*rx)*ny-(dy+dt*ry)*nx
   const j=offset< -45?0:offset>45?2:1
   fronts[j]+=1/(1+dt/10)
   threats[j]+=(b.r===13?1.65:1)/(1+Math.abs(offset)/75)
   if(Math.abs(offset)<60)center+=1/(1+dt/14)
 }
 return [...pressure(s,f,edge),...extra,...fronts,...threats,center,
   (s.b-y)*s.sign.y,(s.a-x)*s.sign.x,(vx-u)*s.sign.x,(vy-v)*s.sign.y,
   edge-y*s.sign.y,edge-x*s.sign.x,Math.abs(y)-Math.abs(x)].map(n=>{
     if(!Number.isFinite(n))throw Error('Bad camera vector')
     return +n.toFixed(4)
   })
}
export function choose(model,x){
 const sum=model.bias.slice()
 for(const root of model.trees){
   let node=root
   while(node.at!==undefined)node=x[node.at]<node.cut?node.left:node.right
   for(let j=0;j<sum.length;j++)sum[j]+=node.vote[j]
 }
 return sum.indexOf(Math.max(...sum))
}

export function dispatch({build,kitehawk:{route:p}},side,create){
 const primary=create({build,kitehawk:p.arms[0]},side)
 const observe=watch(),past=[]
 let fired=false,active,vectorAt,tick,action
 const act=f=>{
   if(!f?.alive)return {}
   if(f.tick===tick)return action
   tick=f.tick
   if(active)return action=active(f)
   const s=observe(f)
   fired||=f.entities.filter(o=>o.color===15&&o.sides===1&&o.radius===9).length>=3
   if(s&&s.t>=p.time&&fired&&s.age<7&&s.team.length){
     vectorAt=vector(s,f,side*z/2)
     const i=p.model?choose(p.model,vectorAt):p.force
     active=i===0?primary:create({build,kitehawk:p.arms[i]},side)
     if(i)for(const frame of past)active(frame)
     past.length=0
     return action=active(f)
   }
   if(past.length<120)past.push(f)
   else {active=primary;past.length=0}
   return action=primary(f)
 }
 act.sample=()=>vectorAt
 return act
}
