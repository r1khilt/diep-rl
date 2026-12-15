// Choose one cursor for every visible escort. Invert the three control
// ranges of the Factory into proposed requests, then test each proposal
// on every escort. The original cursor gets tie preference.
import {z} from '../builds.js'
const clip=(x,m=1)=>Math.max(-m,Math.min(m,x))
const outer=800*z,inner=outer/Math.sqrt(7)
export function acceleration(x,y){
 const d=Math.max(.001,Math.hypot(x,y))
 if(d<inner)return [-x/d,-y/d]
 if(d<outer)return [-y/d,x/d]
 return [x/d,y/d]
}
export const defaults={flank:160,depth:130,separate:60,match:.7,coast:7,dodge:.8,
   fire:5,penalty:.15,approach:0,start:0,delay:2,period:8}
export function escortPlanner(params){
 const p={...defaults,...params}
 let previous,irregular=false
 return (s,a)=>{
   if(previous!==undefined&&s.t-previous>1)irregular=true
   previous=s.t
   if(!s.team.length||s.t<p.start||s.age>10)return a
   const delay=irregular?4:p.delay
   const {x,y,nx,ny,vx,vy,t}=s
   const cursor=[[x+a.aimX*960/.9,y+a.aimY*540/.9]]
   const plans=[]
   let due=false
   for(const [j,q] of s.team.entries()){
     const ax=q.x+q.u*(delay-1),ay=q.y+q.v*(delay-1)
     const distance=Math.hypot(s.a-ax,s.b-ay)
     const flight=Math.max(0,(distance-30-115*(1-Math.exp(-distance/220)))/14.5)
     const lead=delay+.85*flight
     const tx=s.a+lead*vx,ty=s.b+lead*vy
     const phase=(t+delay-q.birth+1)%p.period
     const ready=phase==0||irregular&&(phase===1||phase===p.period-1)
     if(ready)due=true
     // At long range take the outside lane. Once inside the nominal
     // orbit contract toward a point ahead of the rival.
     const lateral=(ax-s.a)*(-ny)+(ay-s.b)*nx
     const sign=Math.abs(lateral)>22?Math.sign(lateral):((j&1)?-1:1)
     const width=p.flank*sign*clip(distance/300)
     const depth=p.depth*clip(distance/300)-p.approach
     let dx=s.a+vx*10-ax-depth*nx-width*ny-p.coast*q.u
     let dy=s.b+vy*10-ay-depth*ny+width*nx-p.coast*q.v
     for(const b of s.team){
       if(b===q)continue
       const m=Math.max(1,Math.hypot(b.x-q.x,b.y-q.y))
       const weight=p.separate*Math.max(0,1-m/145)/m
       dx+=weight*(q.x-b.x);dy+=weight*(q.y-b.y)
     }
     for(const b of s.rounds){
       if(!b.known)continue
       const u=b.u-q.u,v=b.v-q.v,rx=b.x-q.x,ry=b.y-q.y
       const h=-(rx*u+ry*v)/(u*u+v*v+1)
       if(h<1||h>16)continue
       const ex=rx+h*u,ey=ry+h*v,r=Math.max(1,Math.hypot(ex,ey))
       const weight=175*p.dodge*Math.max(0,1-r/75)/r
       dx-=weight*ex;dy-=weight*ey
     }
     const m=Math.max(1,Math.hypot(dx,dy)),u=dx/m,v=dy/m
     const weight=(ready?p.fire:p.match)*Math.min(1,430/Math.max(10,distance))
     plans.push({x:ax,y:ay,u,v,weight,rx:tx-ax,ry:ty-ay})
     const tx0=outer+55,ty0=(outer+inner)/2
     cursor.push([tx,ty],[ax+tx0*u,ay+tx0*v],[ax+ty0*v,ay-ty0*u],[ax-95*u,ay-95*v])
   }
   if(p.keep&&due)return a
   let best=-Infinity,result=a
   for(const [j,c] of cursor.entries()){
     const ax=clip((c[0]-x)*.9/960),ay=clip((c[1]-y)*.9/540)
     let score=j===0?p.penalty:0
     for(const q of plans){
       const dx=x+ax*960/.9-q.x,dy=y+ay*540/.9-q.y
       const [u,v]=acceleration(dx,dy)
       const d=Math.max(1,Math.hypot(dx,dy))
       const miss=(dx*q.ry-dy*q.rx)/d
       const ahead=(dx*q.rx+dy*q.ry)/d
       score+=u*q.u+v*q.v+(ahead>0?q.weight/(1+(miss/(25+.04*ahead))**2):0)
     }
     if(score>best){best=score;result=j?{...a,aimX:ax,aimY:ay}:a}
   }
   return result
 }
}
