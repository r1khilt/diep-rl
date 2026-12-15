import {observe} from '../vtrace/index.js'
import {fan} from '../prismarc/fan.js'
import {z} from '../builds.js'
const clip=(x,b=1)=>Math.max(-b,Math.min(b,x))
// Estimate how much room is left behind each body along the sightline.
const space=(x,y,nx,ny,e)=>Math.min(900,
  Math.abs(nx)<.001?Infinity:(Math.sign(nx)*e-x)/nx,
  Math.abs(ny)<.001?Infinity:(Math.sign(ny)*e-y)/ny)
export function features(f,s,e,hit,clean){
  const {x,y,nx,ny,rx,ry,d,vx,vy,ux,uy}=s
  const u=s.features(0,0)
  return [f.healthFraction,hit,clip(clean/220),d/900,
    space(x+rx,y+ry,nx,ny,e)/900,space(x,y,-nx,-ny,e)/900,
    (vx*nx+vy*ny-ux*nx-uy*ny)/12,Math.abs(vx*ny-vy*nx)/7,
    Math.abs(nx*y-ny*x)/e,u[32],u[33],u[34]-u[35]].map(v=>v+0)
}
export const actions=['hold','compress','pin','lunge','shelter']
export function choose(model,x){
  if(model.fixed!==undefined)return model.fixed
  const gains=[0,0],losses=[0,0]
  for(let q of model.trees){
    while(q.k!==undefined)q=x[q.k]<=q.at?q.left:q.right
    for(let i=0;i<2;i++){
      gains[i]+=q.mean[i]
      losses[i]+=q.loss[i]
    }
  }
  let best=model.margin,code=0
  for(let i=0;i<2;i++){
    const gain=gains[i]/model.trees.length
    const risk=losses[i]/model.trees.length
    if(gain>best&&risk<=model.maxRisk){
      best=gain;code=i===0?1:4
    }
  }
  return code
}
// Interrupt a stalemate with short changes in closing speed. Near an
// incoming cluster, keep the underlying pilot's evasive response.
function move(code,s,a,e,elapsed){
  const {nx,ny,x,y,d,rx,ry,vx,vy}=s
  const room=space(x+rx,y+ry,nx,ny,e)
  if(code===2&&room>490&&elapsed%148>64)return a
  if(code===3&&elapsed%158>87)return a
  const u=s.features(0,0),danger=u[32]*3
  if(code===4&&(danger>.6||elapsed%132>86||d<415))return a
  if(danger>(code===3?3.7:1.65))return a
  const gap=[0,370,290,185,425][code]
  const push=clip((d-gap)/148)*[0,1.25,1.8,2.25,.92][code]
  const tangent=nx*vy-ny*vx
  const slide=code===2?clip(tangent*.27):code===3?(elapsed%158<50?.67:-.67):.06*tangent
  const mx=a.dx+push*nx-slide*ny,my=a.dy+push*ny+slide*nx
  const threshold=.383*Math.hypot(mx,my)
  const dx=Math.abs(mx)>threshold?Math.sign(mx):0,dy=Math.abs(my)>threshold?Math.sign(my):0
  return dx===a.dx&&dy===a.dy?a:{...a,dx,dy}
}
export function createKeelson(model,side,pilot){
  const e=side*z/2,read=observe(e),detect=fan()
  let last,out,first,disabled=false,locked=false,at=null,choice=0,vector=null,changed=0
  let hp=1,heat=0,clean=0
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return out
    if(last!==undefined&&f.tick-last!==1)disabled=true
    last=f.tick
    const a=out=pilot(f)
    if(disabled)return a
    const t=last-(first??=last)
    locked||=detect(f)
    heat=.985*heat+Math.max(0,hp-f.healthFraction)
    clean=hp>f.healthFraction?0:clean+1
    hp=f.healthFraction
    if(t<535)return a
    const s=read(f,t,a)
    if(!locked||t<560||!s||!a.fire)return a
    if(at===null){
      at=t;vector=features(f,s,e,heat,clean)
      choice=choose(model,vector)
    }
    if(!choice||hp<(choice===4?.48:.24)||heat>.18)return a
    out=move(choice,s,a,e,t-at)
    if(out!==a)changed++
    return out
  }
  act.sample=()=>({at,vector,choice,changed})
  return act
}
