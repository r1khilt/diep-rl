import {classify,createSurgeTrap} from '../surge/breach.js'
import {associate,opening} from '../bramble/index.js'
import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'

const lateral=[0,-1,1,-2,2]
// Compare the exposure of five possible crossing lanes. A trap on the
// far side of the target cannot block the route. Predict its deceleration.
export function lane(dx,dy,traps,prior){
 const d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d
 let best=Infinity,pick=0
 for(const k of lateral){
   let loss=.27*k*k+.09*Math.abs(k-prior)
   for(const q of traps){
     const ahead=q.x*nx+q.y*ny
     if(ahead<0||ahead>d+40)continue
     const h=9*(1-.9**(ahead/6))
     const side=(q.y+q.v*h)*nx-(q.x+q.u*h)*ny
     const miss=side-k*85*Math.min(1,ahead/145)
     loss+=Math.max(0,1-(miss/(q.r+75))**2)
   }
   if(loss<best){best=loss;pick=k}
 }
 return pick
}
export function createThicket(p,side,base){
 const detect=classify(),edge=side*z/2,filter=lagFilter()
 let raw,prev=[],tick,out,kind=null,changes=0,last,prior=0,gaps=0
 const steer=createSurgeTrap({Gunner:p},side,()=>raw)
 return Object.assign(f=>{
   if(!f?.alive)return base(f)
   if(tick===f.tick)return out
   tick=f.tick
   raw=base(f)
   const move=p.move?steer(f):raw,s=filter.observe(f),{t,x,y,ux,uy,c,dt}=s
   const done=a=>{
     if(a.dx!==raw.dx||a.dy!==raw.dy||a.aimX!==raw.aimX||a.aimY!==raw.aimY)changes++
     return out=filter.remember(s,a)
   }
   if(dt>1)gaps++
   if(detect(f)!=='Gunner')return done(raw)
   kind='Gunner'
   const traps=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===3)traps.push({x:q.x,y:q.y,wx:x+q.x,wy:y+q.y,u:0,v:0,r:q.radius})
     if(q.sides===1&&q.radius===34){
       const X=x+q.x,Y=y+q.y,h=t-last?.t
       const k=h<=7?.6**h:0
       last={x:X,y:Y,t,u:k?k*last.u+(1-k)*(X-last.x)/h:0,v:k?k*last.v+(1-k)*(Y-last.y)/h:0}
     }
   }
   if(dt>0)associate(traps,prev,dt,x,y)
   prev=traps
   if(p.irregular&&(!c.jitter||gaps<3))return done(raw)
   if(!last||t-last.t>35||(p.gated&&gaps<2))return done(raw)
   const age=Math.min(t-last.t,12),rx=last.x+age*last.u-x,ry=last.y+age*last.v-y
   const d=Math.hypot(rx,ry)||1
   prior=lane(rx,ry,traps,prior)
   const a={...(p.move?move:raw)}
   if(p.move&&p.lane&&prior){
     const angle=Math.atan2(a.dy+p.lane*prior*rx/d,a.dx-p.lane*prior*ry/d)
     const snapped=Math.round(angle*4/Math.PI)*Math.PI/4
     a.dx=Math.round(Math.cos(snapped))||0;a.dy=Math.round(Math.sin(snapped))||0
   }
   if(p.aim){
     const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?0:2
     const {h,g}=slots(s,{fixed,sharp:1,width:1.3,center:p.center})[0]
     const lead=age+h+p.extra+p.lead*Math.max(0,d-125)/18
     const bound=q=>Math.min(edge,Math.max(-edge,q))
     const dx=bound(last.x+lead*last.u)-x-ux*(h-1)*p.drift
     const dy=bound(last.y+lead*last.v)-y-uy*(h-1)*p.drift
     const theta=Math.atan2(dy,dx)+(Math.floor(t/8)%2?1:-1)*g*Math.PI/12*p.stack+opening(dx,dy,traps,h,p.open)
     a.aimX=.55*Math.cos(theta);a.aimY=.55*960/540*Math.sin(theta)
   }
   return done(a)
 },{record:()=>({changes,kind})})
}
