import {response} from './response.js'
import {vision,cost} from '../../pulsar/path.js'
import {gauge} from '../../knot/gauge.js'
import {z} from '../../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
export function motion(base,side,{gain=1,drive=2,range=255,avoid=8,rest=30,hpMin=.55,start=160,speed=2,slide=0,period=80,hold=.25,trust=1,low=0,high=7,carry=0}={},log){
 const sense=gauge(),project=vision(speed),fit=response(12),edge=side*z/2
 let body,out,last,first,off=false,level,changes=0,damage=-Infinity,hp=1,prior,heat=0
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return out
  if(last!==undefined&&last+1!==f.tick)off=true
  last=f.tick
  const a=base(f),prev=out
  out=a
  if(off)return a
  const t=last-(first??=last),x=f.gridX,y=f.gridY,ux=x-prior?.x,uy=y-prior?.y
  prior={x,y}
  if(hp-f.healthFraction>.005)damage=t
  heat=.976*heat+Math.max(0,hp-f.healthFraction)
  hp=f.healthFraction
  if(level===undefined){
   const g=sense(f)
   if(g?.confirmed&&g.accepted>=4&&g.accepted*2>g.n)level=g.level
  }
  if(level===undefined||level<low||level>high)return a
  const foes=project(f,1,level,.78)
  const q=f.entities.find(b=>b.color===15&&!b.self&&b.sides===1&&b.radius===34)
  if(!q)return a
  const X=x+q.x,Y=y+q.y,h=t-body?.t,r=h===1?.55:0
  const u=r?r*body.u+(1-r)*(X-body.X):0,v=r?r*body.v+(1-r)*(Y-body.Y):0
  const U=r?.9*body.U+.1*u:u,V=r?.9*body.V+.1*v:v
  body={X,Y,u,v,U,V,t}
  fit.see(t,X,Y)
  const d=Math.hypot(q.x,q.y)
  if(d<65||!r||!a.fire)return a
  const nx=q.x/d,ny=q.y/d,vel=(nx*v-ny*u)/5,lateral=(nx*uy-ny*ux)/5,trend=(nx*V-ny*U)/5
  const radial=(nx*u+ny*v)/5,wall=clip((X-clip(X,edge-150))/150)*ny-clip((Y-clip(Y,edge-150))/150)*nx
  const features=[1,vel,lateral,trend,vel-trend,vel*radial,lateral*radial,wall,Math.sign(vel),vel*clip(d/650),radial,nx*a.dy-ny*a.dx]
  const pred=clip(fit.predict({x:X,y:Y,nx,ny,scale:150,end:t+30,z:features,base:.5*vel}))
  if(t<start||t-damage<rest||hp<hpMin)return a
  const risk=cost({ux,uy,last:prev,delay:1},foes)
  const forward=drive*clip((d-range)/155)
  const across=gain*pred+carry*vel+slide*(Math.floor(t/period)%2?1:-1)
  let best=-Infinity
  for(let i=0;i<9;i++){
   const dx=i%3-1,dy=Math.floor(i/3)-1,k=Math.hypot(dx,dy)||1
   const vx=dx/k,vy=dy/k
   const margin=edge-Math.max(Math.abs(x+ux*8+vx*75),Math.abs(y+uy*8+vy*75))
   const score=forward*(nx*vx+ny*vy)+across*(nx*vy-ny*vx)+trust*(a.dx*vx+a.dy*vy)
       -avoid*(1+3*heat)*risk[i]+hold*(prev.dx===dx&&prev.dy===dy)-Math.max(0,45-margin)/40
   if(score>best){best=score;out=dx===a.dx&&dy===a.dy?a:{...a,dx,dy}}
  }
  if(log)log({t,d,hp,vel,lateral,radial,pred,level,a,out})
  if(out!==a)changes++
  return out
 }
 act.usage=()=>changes
 act.stats=fit.stats
 return act
}
