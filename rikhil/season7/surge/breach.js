import {rhythm} from './rhythm.js'
import {pursuit} from './pursuit.js'
import {accel,z} from '../builds.js'

const clip=x=>Math.max(-1,Math.min(x,1))
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/n,y:dy/n}
})
const speed=10*accel(0)
const coast=t=>9*(1-.9**t)
const horizons=[5,10,15,20,25].map(t=>({t,c:coast(t),travel:speed*(t-3-coast(t-3))}))

// Require both a trap silhouette and its companion stream of small rounds.
// Ignore radius growth during despawn by latching the first compatible pair.
export function classify(){
 let at=-Infinity,gt=-Infinity,auto=-Infinity,gunner=-Infinity,kind
 return f=>{
   if(kind)return kind
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides===3&&o.radius===12)at=f.tick
     if(o.sides===3&&o.radius===15)gt=f.tick
     if(o.sides===1&&o.radius===10)auto=f.tick
     if(o.sides===1&&o.radius===7)gunner=f.tick
   }
   if(f.tick-Math.min(at,auto)<30)kind='Auto'
   else if(f.tick-Math.min(gt,gunner)<30)kind='Gunner'
   return kind
 }
}
function track(row,old,dt){
 for(const q of row){
   let best=(dt*(q.trap?34:47))**2,match
   for(const b of old){
     if(b.used||b.r!==q.r||b.trap!==q.trap)continue
     const e=(q.x-b.x-b.u*dt)**2+(q.y-b.y-b.v*dt)**2
     if(e<best){best=e;match=b}
   }
   if(match){
     match.used=true
     q.u=(q.x-match.x)/dt
     q.v=(q.y-match.y)/dt
   }
 }
}
export function createBreach(cfg,side,base){
 if(cfg.Gunner?.rhythm){
   const pilot=cfg.Auto?createBreach({Auto:cfg.Auto},side,base):base
   return rhythm(cfg.Gunner,side,pilot,classify())
 }
 const classifyFrame=classify(),edge=side*z/2
 let step=1,prev,last,old=[],action,kind,changes=0,active=0,spin=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(prev?.t===f.tick)return action
   const a=action=base(f)
   const x=f.gridX,y=f.gridY,t=f.tick,dt=prev?t-prev.t:1
   const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
   step=.82*step+.18*dt
   prev={x,y,t}
   const row=[]
   let body
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides===1&&o.radius===34){body={x:x+o.x,y:y+o.y,t,u:0,v:0};continue}
     if(o.sides===1||o.sides===3)row.push({x:x+o.x,y:y+o.y,u:0,v:0,r:o.radius,trap:o.sides===3})
   }
   if(body){
     if(last&&t-last.t<7){
       const h=t-last.t
       body.u=.52*last.u+.48*(body.x-last.x)/h
       body.v=.52*last.v+.48*(body.y-last.y)/h
     }
     last=body
   }
   kind=classifyFrame(f)
   if(kind)track(row,old,dt)
   old=row
   const p=cfg[kind]
   if(!p||!last||t-last.t>(p.pursuit?110:38))return a
   if(p.pursuit&&step<1.08)return a
   active++
   const h=Math.min(12,t-last.t)
   const rx=last.x+last.u*h-x,ry=last.y+last.v*h-y,d=Math.max(1,Math.hypot(rx,ry))
   if(p.pursuit){
     changes++
     return action=pursuit(p,{x,y,ux,uy,rx,ry,d,last,t,edge,step},a)
   }
   const nx=rx/d,ny=ry/d
   const risk=new Float64Array(9)
   let cover=0,sideCost=0
   for(const q of row){
     const sx=q.x-x,sy=q.y-y,v=Math.hypot(q.u,q.v)
     if(q.trap){
       const along=sx*nx+sy*ny,across=sy*nx-sx*ny
       if(along>0&&along<d&&Math.abs(across)<145){
         const z=1-Math.abs(across)/145
         cover+=z;sideCost+=z*Math.sign(across)
       }
     }else if(v<6||sx*q.u+sy*q.v>=0)continue
     const ratio=q.trap?0:Math.min(1,16/v)
     const cost=new Float64Array(9)
     for(const {c,t,travel} of horizons){
       const motion=c+ratio*(t-c)
       const ax=sx+q.u*motion-ux*c,ay=sy+q.v*motion-uy*c
       if(ax*ax+ay*ay>(travel+110)**2)continue
       for(let i=0;i<9;i++){
         const e=((ax-travel*dirs[i].x)**2+(ay-travel*dirs[i].y)**2)/(34+q.r+p.margin)**2
         if(e<2)cost[i]=Math.max(cost[i],(2-e)/(.4+e)*(1-t/40))
       }
     }
     for(let i=0;i<9;i++)risk[i]+=cost[i]*(q.trap?p.trap:p.bullet)
   }
   // Commit to passing one side until another lane has a clear advantage.
   const wall=q=>Math.sign(q)*Math.max(0,(Math.abs(q)+135-edge)/135)
   const wx=wall(x),wy=wall(y)
   const bias=p.flank*clip(-sideCost)+p.wall*(wx*ny-wy*nx)+p.follow*(nx*last.v-ny*last.u)/7
   spin=Math.sign(bias+(spin||1)*p.lock)||1
   const radial=2.5*clip((d-p.gap)/110)
   const orbit=spin*(p.orbit+p.screen*Math.min(1,cover))
   const mx=nx*radial-ny*orbit+p.chase*last.u/7-p.wall*wx+p.base*a.dx
   const my=ny*radial+nx*orbit+p.chase*last.v/7-p.wall*wy+p.base*a.dy
   let best=-Infinity,move
   for(let i=0;i<9;i++){
     const dir=dirs[i],v=dir.x*mx+dir.y*my-risk[i]
     if(v>best){move=dir;best=v}
   }
   if(move.dx===a.dx&&move.dy===a.dy)return a
   changes++
   return action={...a,dx:move.dx,dy:move.dy}
 }
 act.usage=()=>({kind:kind??null,active,changes})
 return act
}

// Public dispatch name is distinct from the existing Breach striker.
export {createBreach as createSurgeTrap}
