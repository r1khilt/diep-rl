import {coast,group,H,cruise,muzzle,travel,rad} from './fan.js'
import {resolve,track} from '../ripple/lanes.js'
import {calibrate} from '../refraction/index.js'

// One reusable projection per visible or predicted round. The fields are
// relative to the current camera. Horizons are measured in camera ticks.
export function field(config){
 const calibration=config?calibrate(config):null,home=calibration?.home
 let rival
 const slots=[],allies=[],foes=[]
 let count=0,old=[],last,ox,oy,command
 function allocate(ally,r,start,strength,q){
   const item=slots[count]??={x:new Float64Array(H+1),y:new Float64Array(H+1),bank:new Float64Array(H+1)}
   count++
   item.start=start;item.r=r;item.power=r===14?1:.6
   item.bank.fill(0,0,start)
   item.left=q?q.left:item.power*strength
   item.source=q
   ;(ally?allies:foes).push(item)
   return item
 }
 function virtual(ally,g,start,x,y,angle,strength){
   const q=allocate(ally,g?10:14,start,strength,null),u=Math.cos(angle),v=Math.sin(angle)
   const arc=(ally?home:rival)?.arc??travel
   for(let h=start;h<=H;h++){
     const distance=muzzle[g]+arc[h-start]
     q.x[h]=x+u*distance;q.y[h]=y+v*distance
   }
 }
 function visible(f,s,rhythm){
   const same=last===s.t-1
   old=track(f,same?old:[])
   for(const q of old){
     const curve=q.ally?home:rival
     let u=q.u,v=q.v,m=Math.hypot(u,v)
     if(m<6){
       if(!same||!rhythm.prior)continue
       // A newly observed shot originates at the previous camera position.
       const a=q.x-(q.ally?ox:rhythm.prior.x),b=q.y-(q.ally?oy:rhythm.prior.y)
       const d=Math.hypot(a,b)
       if(d<39||d>71)continue
       m=curve?.initial??(cruise+29.5*cruise/41/.9);u=a*m/d;v=b*m/d
     }
     const tx=q.ax-(q.ally?s.rx:0),ty=q.ay-(q.ally?s.ry:0)
     const dot=tx*u+ty*v,cross=tx*v-ty*u
     if(dot>0&&tx*tx+ty*ty>120**2||Math.abs(cross)>m*225)continue
     const k=(curve?.cruise??cruise)/m,b=allocate(q.ally,q.r,0,1,q)
     for(let h=0;h<=H;h++){
       const step=coast[h]+k*(h-coast[h])
       b.x[h]=q.ax+u*step;b.y[h]=q.ay+v*step
     }
   }
   ox=s.x;oy=s.y;last=s.t
 }
 function emit(s,clock,p,ally){
   const {rx,ry,ux,uy,vx,vy,d,t}=s
   const phase=ally?2:clock.phase
   const ax=ally?0:rx,ay=ally?0:ry,bx=ally?rx:0,by=ally?ry:0
   const u=ally?ux:vx,v=ally?uy:vy,w=ally?vx:ux,z=ally?vy:uy
   if(!ally&&!clock.locked)return
   for(let h=1;h<=p.future;h++){
     const g=group[(t+h+16-phase)%16]
     if(g<0||ally&&h===2)continue
     const x=ax+u*coast[h-1],y=ay+v*coast[h-1]
     const spin=((t+h-phase+16)%16)>=8?1:-1
     const lead=coast[Math.min(H,h+Math.max(0,Math.round(p.lead*(d-muzzle[g])/26)))]
     let line=Math.atan2(by+w*lead-y,bx+z*lead-x)+spin*g*rad*.08
     if(!ally)line+=p.bias*(clock.bias[g]-spin*g*rad*.08)
     if(ally&&h===1&&command)line=Math.atan2(command.y-s.y-y,command.x-s.x-x)-spin*g*rad
     const strength=Math.max(.1,(ally?p.own:p.incoming)*(1-h/25))
     virtual(ally,g,h,x,y,line,strength)
     if(g&&g<=2)virtual(ally,g,h,x,y,line+2*spin*g*rad,strength)
   }
 }
 function project(f,s,clock,p,trackOnly=false){
   allies.length=foes.length=count=0
   if(calibration)rival=calibration.see(f)
   visible(f,s,clock)
   if(!trackOnly){emit(s,clock,p,false);emit(s,clock,p,true)}
   const end=trackOnly?0:H
   const collisions=[]
   for(const a of allies)for(const b of foes){
     const r2=(a.r+b.r)**2,start=Math.max(a.start,b.start)
     const dx=a.x[start]-b.x[start],dy=a.y[start]-b.y[start]
     const du=a.x[start+1]-b.x[start+1]-dx,dv=a.y[start+1]-b.y[start+1]-dy
     if(dx*du+dy*dv>=0&&dx*dx+dy*dy>r2)continue
     for(let h=start;h<=end;h++){
       const x=a.x[h]-b.x[h],y=a.y[h]-b.y[h]
       if(x*x+y*y<r2)(collisions[h]??=[]).push(a,b)
     }
   }
   for(let h=0;h<=end;h++){
     const hit=collisions[h]
     if(hit)for(let i=0;i<hit.length;i+=2)resolve(hit[i],hit[i+1],p.rate)
     for(let i=0;i<count;i++){
       const q=slots[i]
       if(q.start<=h)q.bank[h]=q.left
       if(!h&&q.source)q.source.carry=q.left
     }
   }
   return home?{allies,foes,arc:home.arc}:{allies,foes}
 }
 const remember=(s,a)=>command={x:s.x+960*a.aimX,y:s.y+540*a.aimY}
 return {project,remember}
}
