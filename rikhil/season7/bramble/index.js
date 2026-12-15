import {z,accel} from '../builds.js'
import {lagFilter,slots} from '../drift/filter.js'

const norm=Math.hypot
const clip=(x,r=1)=>Math.max(-r,Math.min(x,r))
const directions=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,r=norm(dx,dy)||1
 return {dx,dy,x:dx/r,y:dy/r}
})
const coast=h=>9*(1-.9**h)
const rollout=[5,10,15,20,25].map(h=>({h,c:coast(h),travel:10*accel(0)*(h-4-coast(h-4))}))

// Require three separate launch directions in the strict deployment gate.
// A fading rear Gunner trap can grow to 24, so require a near-body
// large release without small rounds or a simultaneous 15.
export function detector(strictTri=false){
 let kind,blocked=false
 return f=>{
   if(kind||blocked)return kind
   let body
   const traps=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===1&&q.radius===34)body=q
     else if(q.sides===3)traps.push(q)
     else if(q.sides===1&&q.radius<=10)blocked=true
   }
   if(!body||blocked)return
   const rays=[]
   for(const q of traps){
     const x=q.x-body.x,y=q.y-body.y,d=norm(x,y)
     if(d<28||d>155)continue
     if(q.radius===24&&d<=110&&!traps.some(o=>o.radius===15))return kind='Mega'
     if(q.radius===12){
       for(const [j,[a,b,r]] of rays.entries()){
         const dot=(x*a+y*b)/(r*d)
         if(Math.abs(d-r)>=32||dot>=-.18||dot<=-.85)continue
         if(!strictTri)return kind='Tri'
         for(let i=0;i<j;i++){
           const [u,v,h]=rays[i]
           if(Math.max(h,r,d)-Math.min(h,r,d)>24)continue
           const first=(x*u+y*v)/(h*d),second=(a*u+b*v)/(h*r)
           if(first<-.18&&first>-.85&&second<-.18&&second>-.85){
             // The muzzle ring is about 41 camera pixels. Older traps
             // can form a triangle too, but rarely a centered launch.
             if(strictTri==='release'&&(Math.min(h,r,d)<36||Math.max(h,r,d)>48||
               Math.max(h,r,d)-Math.min(h,r,d)>5||norm(x+a+u,y+b+v)>10))continue
             return kind='Tri'
           }
         }
       }
       rays.push([x,y,d])
     }
   }
 }
}
export function associate(traps,old,dt,x,y){
 for(const q of traps){
   let dist=(dt*33)**2,best
   for(const b of old){
     if(b.used||b.r!==q.r)continue
     const e=(q.x+x-b.wx-b.u*dt)**2+(q.y+y-b.wy-b.v*dt)**2
     if(e<dist){dist=e;best=b}
   }
   if(best){
     best.used=true
     q.u=(q.x+x-best.wx)/dt;q.v=(q.y+y-best.wy)/dt
   }
 }
}
export function steer(p,s,a,traps){
 const {x,y,ux,uy,edge,rx,ry,d,u,v,spin}=s
 const nx=rx/d,ny=ry/d
 const risk=new Float64Array(9)
 let screen=0
 for(const q of traps){
   const cross=ny*q.x-nx*q.y,along=q.x*nx+q.y*ny
   if(along>0&&along<d&&Math.abs(cross)<120)screen+=1-Math.abs(cross)/120
   if(q.x*q.x+q.y*q.y>440**2)continue
   const costs=new Float64Array(9)
   for(const {c,travel,h} of rollout){
     const ax=q.x+(q.u-ux)*c,ay=q.y+(q.v-uy)*c
     if(ax*ax+ay*ay>(travel+140)**2)continue
     for(let k=0;k<9;k++){
       const dir=directions[k]
       const e=((ax-travel*dir.x)**2+(ay-travel*dir.y)**2)/(34+q.r+p.margin)**2
       if(e<2)costs[k]=Math.max(costs[k],(2-e)/(.32+e)*(1-h/45))
     }
   }
   for(let i=0;i<9;i++)risk[i]+=costs[i]
 }
 const near=q=>Math.sign(q)*Math.max(0,(Math.abs(q)+130-edge)/130)
 const radial=2.4*clip((d-p.gap)/125),slide=spin*(p.slide+Math.min(1,screen)*p.flank)
 const mx=nx*radial-ny*slide+p.base*a.dx+p.follow*u/7-2.2*near(x)
 const my=ny*radial+nx*slide+p.base*a.dy+p.follow*v/7-2.2*near(y)
 let score=-Infinity,move
 for(let i=0;i<9;i++){
   const dir=directions[i],value=dir.x*mx+dir.y*my-p.avoid*risk[i]
   if(value>score){move=dir;score=value}
 }
 return {...a,dx:move.dx,dy:move.dy}
}
// Sweep five target offsets inside the visible body disc. Prefer the
// center unless an extrapolated triangle would cover that line.
export function opening(x,y,traps,delay,weight){
 if(!weight)return 0
 const d=norm(x,y)||1,nx=x/d,ny=y/d
 let loss=Infinity,offset=0
 for(const k of [0,-16,16,-31,31]){
   let value=(k/32)**2
   for(const q of traps){
     const r=q.x*nx+q.y*ny
     if(r<35||r>d)continue
     const dt=coast(delay+Math.max(0,r-120)/18)
     const miss=(q.y+q.v*dt)*nx-(q.x+q.u*dt)*ny-r*k/d
     value+=weight*Math.max(0,1-(miss/(q.r+14))**2)
   }
   if(value<loss){loss=value;offset=k}
 }
 return Math.atan2(offset,d)
}
export function createBramble(cfg,side,base){
 const detect=detector(cfg.strictTri),filter=lagFilter(),edge=side*z/2
 let tick,out,last,old=[],spin=0,kind,changes=0,gaps=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===tick)return out
   tick=f.tick
   const a=base(f),l=filter.observe(f)
   const done=q=>out=filter.remember(l,q)
   const {t,x,y,ux,uy,dt,c}=l
   if(dt>1)gaps++
   kind=detect(f)
   const p=cfg[kind]
   if(!p)return done(a)
   const traps=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===3)traps.push({x:q.x,y:q.y,wx:x+q.x,wy:y+q.y,r:q.radius,u:0,v:0})
     if(q.sides===1&&q.radius===34){
       const ax=x+q.x,ay=y+q.y,h=t-last?.t
       const u=h<=7?.5*(last.u+(ax-last.x)/h):0,v=h<=7?.5*(last.v+(ay-last.y)/h):0
       last={x:ax,y:ay,u,v,t}
     }
   }
   if(dt>0)associate(traps,old,dt,x,y)
   old=traps
   if(!last||t-last.t>36||gaps<2||c.half)return done(a)
   const {u,v}=last,age=Math.min(12,t-last.t)
   const rx=last.x+age*u-x,ry=last.y+age*v-y,d=Math.max(1,norm(rx,ry))
   const wall=(ry*(x/edge)**5-rx*(y/edge)**5)/d
   spin=Math.sign((spin||1)*.7+wall*2+(rx*v-ry*u)/d*p.bias/7)||1
   let result=steer(p,{x,y,ux,uy,edge,rx,ry,d,u,v,spin},a,traps)
   if(p.aim){
     const {h,g}=slots(l,{sharp:1,width:1.4,center:p.center})[0]
     const lead=h+p.lead*Math.max(0,d-110)/18
     const dx=clip(last.x+(age+lead)*u,edge)-x-ux*(h-1)*p.drift
     const dy=clip(last.y+(age+lead)*v,edge)-y-uy*(h-1)*p.drift
     const sign=Math.floor(t/8)%2?1:-1
     const angle=Math.atan2(dy,dx)+sign*g*Math.PI/12+opening(dx,dy,traps,h,p.open)
     result.aimX=.55*Math.cos(angle);result.aimY=.55*960/540*Math.sin(angle)
   }
   if(result.dx!==a.dx||result.dy!==a.dy||result.aimX!==a.aimX||result.aimY!==a.aimY)changes++
   return done(result)
 }
 act.bramble=()=>({kind:kind??null,changes})
 return act
}
