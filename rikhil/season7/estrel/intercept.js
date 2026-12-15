import {position} from './tether.js'
// The mask preserves the firing windows of School. Each due unit votes
// for a common world cursor based on a conditional movement forecast.
import {watch} from '../pincer/index.js'
import {z} from '../builds.js'
import {associate,observeShots} from '../quay/index.js'
const norm=Math.hypot,clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
export const coast=h=>9*(1-.9**h)
export function context(s,a,edge,prev){
 const {x,y,u,v,nx,ny,vx,vy,d,team,rounds}=s
 let forceX=0,forceY=0,weight=0,threat=0
 for(const q of team){
  const r=norm(q.x-s.a,q.y-s.b)||1
  const w=1/(1+(r/230)**2)
  weight+=w;forceX+=w*(s.a-q.x)/r;forceY+=w*(s.b-q.y)/r
 }
 for(const q of rounds){
  const dx=q.x-x,dy=q.y-y
  if(Math.abs(dx*ny-dy*nx)<85&&dx*nx+dy*ny>0)threat+=1/(1+(dx*dx+dy*dy)/90000)
 }
 const dt=s.t-prev?.t
 const ax=dt<=5?(vx-prev.vx)/dt:0,ay=dt<=5?(vy-prev.vy)/dt:0
 const ex=s.a/edge,ey=s.b/edge
 const speed=norm(vx,vy)
 const chase=nx*vx+ny*vy,going=nx*u+ny*v,weak=clip((d-420)/200)
 const side=ny*vx-nx*vy,lateral=ny*u-nx*v
 function axis(n,k,r,speedAxis,acc,me,move,pos,away,across){
  return [n,k,speedAxis/6,acc,me/8,move,pos,pos**7,away,across,
    n*weak,n*chase/6,n*going/7,n*weight,n*threat,n*speed/7,
    speedAxis*weak/7,speedAxis*weight/7,speedAxis*threat/7,
    r*side/6,r*lateral/7,r*side*weak/6,r*lateral*weak/7,
    n*clip((s.t-60)/50),n*Math.abs(pos)**5]
 }
 return [axis(nx,Math.sign(nx),ny,vx,ax,u,a.dx,ex,forceX,ny*(ny*forceX-nx*forceY)),
  axis(ny,Math.sign(ny),-nx,vy,ay,v,a.dy,ey,forceY,-nx*(ny*forceX-nx*forceY))]
}
export function inputs(row,h){
 const t=(h-18)/14
 return [...row,...row.map(x=>x*t)]
}
function predict(row,h,w){
 const t=(h-18)/14
 let v=0
 for(let i=0;i<row.length;i++)v+=row[i]*(w[i]+t*w[i+row.length])
 return clip(v,10)
}
export function intercept(build,side,prior,p,observe){
 const edge=side*z/2,track=watch(),period=Math.ceil(15*.914**build.stats[1])
 const {aim,w,mix=1}=p
 let last,out,prev,old=[],firstGap,broken=false,changed=false
 const act=f=>{
  if(!f?.alive)return {}
  if(last===f.tick)return out
  const dt=last===undefined?1:f.tick-last
  if(last!==undefined){
   firstGap??=dt
   if(dt!==firstGap)broken=true
  }
  last=f.tick;changed=false
  const a=out=prior(f),s=track(f)
  if(!s)return a
  const {x,y,t,team}=s
  const shots=[]
  for(const q of f.entities)if(q.color===2&&!q.self&&q.radius===8&&q.sides===1)
   shots.push({x:x+q.x/.9,y:y+q.y/.9,r:8,friend:true,u:0,v:0,birth:t})
  associate(shots,old,dt);old=shots;observeShots(team,shots,t,period)
  const features=context(s,a,edge,prev)
  prev=s
  if(observe)observe(s,features)
  if(!team.length||s.age>aim.stale||t<aim.start)return a
  const delay=broken?aim.uncertain:firstGap===2?aim.half:2
  const finish=b=>{
   out=p.tether?position(s,b,p.tether,delay,period):b
   changed=out.aimX!==a.aimX||out.aimY!==a.aimY
   return out
  }
  if(!w)return finish(a)
  const window=broken?aim.scatter:firstGap===2?aim.pair:aim.window
  let X=0,Y=0,mass=0
  for(const q of team){
   const phase=(t+delay-(q.last??q.birth-1)+2*period)%period
   const off=Math.min(phase,period-phase)
   if(off>window)continue
   const rx=q.x+(delay-1)*q.u,ry=q.y+(delay-1)*q.v
   let ax=s.a,ay=s.b
   for(let step=0;step<2;step++){
    const d=norm(ax-rx,ay-ry)
    const h=delay+(p.extra??aim.extra)+(p.lead??aim.lead)*Math.max(0,(d-30-115*(1-Math.exp(-d/220)))/14.5)
    const c=coast(h),r=Math.min(42,h)
    ax=clip(s.a+c*s.vx+(h-c)*predict(features[0],r,w),edge)
    ay=clip(s.b+c*s.vy+(h-c)*predict(features[1],r,w),edge)
   }
   const weight=1/((1+off)*(90+norm(ax-rx,ay-ry)))
   X+=weight*ax;Y+=weight*ay;mass+=weight
  }
  if(!mass||!a.fire)return finish(a)
  const aimX=clip((1-mix)*a.aimX+mix*(X/mass-x)*.9/960)
  const aimY=clip((1-mix)*a.aimY+mix*(Y/mass-y)*.9/540)
  return finish({...a,aimX,aimY})
 }
 act.changed=()=>changed
 return act
}
