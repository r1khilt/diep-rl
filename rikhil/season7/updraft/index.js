import {lagFilter,slots} from '../drift/filter.js'
import {z,accel} from '../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const norm=Math.hypot

// Look for the rearward 60-degree pair. Boosters add a shorter second
// pair at 90 degrees, Fighters add a perpendicular line through the body.
// Wait to resolve that ambiguity before committing against Tri-Angle.
export function identify(){
 let narrow=0,wide=0,slow=false,first,blocked=false,prior=-99,lastWide=-99,mode
 return (f,b)=>{
   if(mode||blocked||!b)return mode
   const rays=[]
   let a=false,w=false
   const d=norm(b.x,b.y)||1
   for(const q of f.entities){
     if(q.self||q.color!==15||q===b)continue
     if(q.sides!==1||q.radius<14||q.radius>=26){blocked=true;return}
     if(q.radius!==14)continue
     const x=q.x-b.x,y=q.y-b.y,r=norm(x,y)
     if(r<40||r>129)continue
     for(const u of rays){
       const dot=(x*u.x+y*u.y)/(r*u.r)
       if(Math.abs(u.r-r)>24)continue
       if(dot<-.9&&r<78&&u.r<78){blocked=true;return}
       const rear=((u.x+x)*b.x+(u.y+y)*b.y)/(d*(u.r+r))
       if(rear<.3)continue
       const span=norm(x-u.x,y-u.y),avg=(r+u.r)/2
       if(dot>.25&&dot<.73&&((avg<79&&span>=47&&span<70)||(avg>=79&&span>=73&&span<111)))a=true
       if(dot>-.24&&dot<=.25&&((avg<67&&span>=65&&span<=83)||(avg>=70&&span>=102&&span<147)))w=true
     }
     rays.push({x,y,r})
   }
   const t=f.tick
   if(a&&t-prior>=5){first??=t;if(t-prior>=12&&t-prior<=17)slow=true;prior=t;narrow++}
   if(w&&t-lastWide>=5){lastWide=t;wide++}
   if(wide&&narrow&&Math.abs(lastWide-prior)>=2)return mode='Booster'
   if(!wide&&slow&&narrow>=3&&t-first>=26&&t>=46)return mode='TriAngle'
 }
}
export function forecast(q,h,turn,edge){
 const a=h*turn
 const s=Math.abs(a)<.0001?1:Math.sin(a)/a
 const c=Math.abs(a)<.0001?0:(1-Math.cos(a))/a
 return [clip(q.x+h*(q.u*s-q.v*c),edge),clip(q.y+h*(q.v*s+q.u*c),edge)]
}
const moves=Array.from({length:8},(_,i)=>{
 const a=i*Math.PI/4
 return {x:Math.cos(a),y:Math.sin(a),dx:Math.round(Math.cos(a))||0,dy:Math.round(Math.sin(a))||0}
})
const coast=h=>9*(1-.9**h)
const speed=10*accel(0)
// Infer incoming velocities by short camera correspondences, then score
// the nearest approach after the visible delay and inertial coast.
export function avoid(shots,old,s,delay){
 const risk=new Float64Array(8),cost=new Float64Array(8)
 if(!s.dt||s.dt>6)return risk
 for(const q of shots){
   const x=q.x-s.x,y=q.y-s.y
   if(x*x+y*y>660**2)continue
   let best=Infinity,u,v
   for(const a of old){
     const dx=(q.x-a.x)/s.dt,dy=(q.y-a.y)/s.dt
     const mag=norm(dx,dy)
     if(mag>41||mag<12||x*dx+y*dy>=0)continue
     const diff=Math.abs(mag-24)
     if(diff<best){best=diff;u=dx;v=dy}
   }
   if(best===Infinity)continue
   cost.fill(0)
   for(let h=delay+1;h<=27;h+=2){
     const c=coast(h),reach=speed*(h-delay-coast(h-delay))
     const t=c+Math.min(1,18/norm(u,v))*(h-c)
     const ax=x+t*u-c*s.ux,ay=y+t*v-c*s.uy
     if(ax*ax+ay*ay>(reach+118)**2)continue
     for(let i=0;i<8;i++){
       const r=((ax-reach*moves[i].x)**2+(ay-reach*moves[i].y)**2)/63**2
       if(r<2)cost[i]=Math.max(cost[i],(2-r)/(r+.4)*(1-h/40))
     }
   }
   for(let i=0;i<8;i++)risk[i]+=cost[i]
 }
 return risk
}
export function createUpdraft(cfg,side,base){
 const edge=side*z/2,filter=lagFilter(),sense=identify()
 let last,tick,out,kind,changes=0,gaps=0,old=[]
 const trail=[]
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===tick)return out
   tick=f.tick
   const a=base(f),s=filter.observe(f),{x,y,ux,uy,t,c,dt}=s
   const done=b=>out=filter.remember(s,b)
   if(dt>1)gaps++
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   kind=sense(f,b)
   if(b){
     const h=t-last?.t,X=x+b.x,Y=y+b.y
     let u=0,v=0,turn=0
     if(h<=8){
       const k=.68**h
       u=k*last.u+(1-k)*(X-last.x)/h
       v=k*last.v+(1-k)*(Y-last.y)/h
       while(trail.length&&t-trail[0].t>14)trail.shift()
       const z=trail[0]
       if(z&&t-z.t>=6&&norm(z.u,z.v)>2&&norm(u,v)>2)
         turn=clip(Math.atan2(z.u*v-z.v*u,z.u*u+z.v*v)/(t-z.t),.045)
     }else trail.length=0
     last={x:X,y:Y,t,u,v,turn}
     trail.push(last)
   }
   const p=cfg[kind]
   if(!p||!last||t-last.t>44||(p.gapOnly&&gaps<2))return done(a)
   const age=Math.min(t-last.t,16),rx=last.x-x,ry=last.y-y,d=norm(rx,ry)||1
   const nx=rx/d,ny=ry/d
   const angular=clip((nx*(last.v-uy)-ny*(last.u-ux))/Math.max(150,d),.04)
   const turn=clip(p.turn*last.turn+p.arc*angular,.055)
   const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?0:2
   const {h,g}=slots(s,{fixed,sharp:1,width:c.jitter?1.45:.7,center:p.center})[0]
   const sx=x+ux*(h-1)*p.self,sy=y+uy*(h-1)*p.self
   let distance=d,dx=rx,dy=ry
   for(let j=0;j<3;j++){
     const lead=age+h+p.extra+p.lead*Math.max(0,distance-144)/18
     const [X,Y]=forecast(last,lead,turn,edge)
     dx=X-sx;dy=Y-sy
     distance=norm(dx,dy)
   }
   const sign=Math.floor(t/8)%2?1:-1
   const theta=Math.atan2(dy,dx)+sign*g*Math.PI/12
   const result={...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
   if(p.move){
     const towards=2.5*clip((d-p.range)/140)
     const cut=p.cut*clip((nx*last.v-ny*last.u)/5)
     const flank=cut+p.slide*(Math.floor(t/p.period)%2?1:-1)
     const wall=x=>Math.sign(x)*Math.max(0,(Math.abs(x)+145-edge)/145)
     const mx=towards*nx-flank*ny+p.base*a.dx-2.2*wall(x)+p.follow*last.u/8
     const my=towards*ny+flank*nx+p.base*a.dy-2.2*wall(y)+p.follow*last.v/8
     const angle=Math.round(Math.atan2(my,mx)*4/Math.PI)*Math.PI/4
     result.dx=Math.round(Math.cos(angle))||0;result.dy=Math.round(Math.sin(angle))||0
     if(p.dodge){
       const shots=f.entities.filter(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===14)
         .map(q=>({x:x+q.x,y:y+q.y}))
       const risk=avoid(shots,old,s,Math.round(fixed||s.mean))
       old=shots
       let best=-Infinity
       for(let i=0;i<8;i++){
         const q=moves[i],value=q.x*mx+q.y*my-p.dodge*risk[i]
         if(value>best){best=value;result.dx=q.dx;result.dy=q.dy}
       }
     }
   }
   if(result.aimX!==a.aimX||result.aimY!==a.aimY||result.dx!==a.dx||result.dy!==a.dy)changes++
   return done(result)
 }
 act.record=()=>({kind:kind??null,changes})
 return act
}
