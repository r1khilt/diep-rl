import {clock} from '../kittiwake/clock.js'
import {z} from '../builds.js'
export const step=Math.PI/12
export const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
export const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
// A missing muzzle frame shifts a launch pair one frame farther out.
// Retain the separation of the pair even if its apparent radius changes.
export function gate(){
 let center=-Infinity,last=-Infinity,locked=false
 const recent=new Array(6).fill(-Infinity)
 return (f,b)=>{
   if(locked||!b)return locked
   const row=[]
   for(const q of f.entities){
     if(q.color!==15||q.self||q.sides!==1)continue
     const x=q.x-b.x,y=q.y-b.y,d=Math.hypot(x,y)
     if(d<33||d>116)continue
     if(q.radius===14)center=f.tick
     if(q.radius===10)row.push({x,y,d})
   }
   for(let j=0;j<row.length;j++)for(let k=0;k<j;k++){
     const a=row[j],c=row[k]
     if(Math.abs(a.d-c.d)>20)continue
     const angle=Math.acos(clip((a.x*c.x+a.y*c.y)/(a.d*c.d)))
     const g=Math.round(angle/(2*step))
     if(g>0&&g<=5&&Math.abs(angle-2*g*step)<.16)recent[g]=f.tick
   }
   if(f.tick-center<=54&&recent.filter(q=>f.tick-q<=54).length>=2)locked=true
   last=f.tick
   return locked
 }
}
export function observer(side){
 const timer=clock(),detect=gate(),edge=side*z/2
 let prev,priorOffset,stable=0,old=[],heat=0,lastHp=1,trend=0,volley=0
 return f=>{
   const l=timer.observe(f),{x,y,ux,uy,t,c}=l
   stable=priorOffset===c.offset?stable+1:1
   priorOffset=c.offset
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   const fan=detect(f,b)
   const health=f.healthFraction
   heat=heat*.89+Math.max(0,lastHp-health)
   lastHp=health
   const shots=[]
   for(const q of f.entities){
     if(q.color!==15||q.self||q.sides!==1||![10,14].includes(q.radius))continue
     const a=q.x+x,v=q.y+y
     let match,loss=80**2
     for(const p of old){
       if(p.used||p.r!==q.radius)continue
       const dist=(p.x+2*p.u-a)**2+(p.y+2*p.v-v)**2
       if(dist<loss){match=p;loss=dist}
     }
     if(match)match.used=true
     shots.push({x:a,y:v,rx:q.x,ry:q.y,r:q.radius,u:match?(a-match.x)/2:0,v:match?(v-match.y)/2:0})
   }
   old=shots
   if(!b)return
   const ax=x+b.x,ay=y+b.y,dt=prev?t-prev.t:Infinity
   const k=dt<8?.58**dt:0
   const vx=dt<8?k*prev.vx+(1-k)*(ax-prev.ax)/dt:0
   const vy=dt<8?k*prev.vy+(1-k)*(ay-prev.ay)/dt:0
   const du=dt<8?vx-prev.vx:0,dv=dt<8?vy-prev.vy:0
   prev={ax,ay,vx,vy,t}
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   const cross=(a,b)=>nx*b-ny*a,dot=(a,b)=>nx*a+ny*b
   let right=0,left=0,center=0,gap=1,swarm=0
   for(const q of shots){
     const speed=Math.hypot(q.u,q.v)
     if(speed<7||speed>38)continue
     const h=-(q.rx*q.u+q.ry*q.v)/(speed*speed)
     if(h<0||h>42)continue
     const side=cross(q.rx+h*q.u-ux*7,q.ry+h*q.v-uy*7)
     const along=dot(q.rx,q.ry)
     if(along<0||along>d+40)continue
     const risk=Math.exp(-.5*(side/96)**2)*(1-h/48)*(q.r===14?1:.6)
     if(side>0)right+=risk
     else left+=risk
     if(Math.abs(side)<45){center+=risk;gap=Math.min(gap,h/36)}
     if(h>16)swarm+=risk
   }
   const lateral=cross(vx,vy)/6
   trend=.83*trend+.17*lateral
   volley=.74*volley+.26*center
   const wall=(a,b)=>Math.max(0,Math.abs(a)+150-edge)*Math.sign(a)/150*b
   const features=[1,(d-480)/235,c.offset/6-1,dot(vx,vy)/6,lateral,dot(ux,uy)/6,cross(ux,uy)/6,
     cross(du,dv)/2,trend,center,volley,right-left,gap,swarm,heat*10,health,
     wall(ax,-ny)+wall(ay,nx),wall(x,-ny)+wall(y,nx),
     Math.sin(Math.atan2(ny,nx)*4),Math.cos(Math.atan2(ny,nx)*4)]
   return {active:fan&&l.half&&c.offset%2===1&&c.offset>=3&&c.offset<=11&&c.points>=4&&stable>=4&&d>75,
     t,x,y,ax,ay,ux,uy,nx,ny,d,line:Math.atan2(ny,nx),offset:c.offset,features:features.map(k=>Math.round(100*clip(k,2))/100),
     shots,health,fan,center,right,left,volley,swarm,gap}
 }
}
