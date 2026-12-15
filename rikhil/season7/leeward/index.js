import {z,accel} from '../builds.js'
import {lagFilter,slots} from '../drift/filter.js'
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v)),norm=Math.hypot
const coast=h=>9*(1-.9**h)
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=norm(dx,dy)||1
 return {dx,dy,x:dx/n,y:dy/n}
})
const cruise=10*accel(0)
const steps=Array.from({length:40},(_,i)=>({h:i,c:coast(i),travel:cruise*(i-coast(i))}))
export function watch(){
 let prev=[],body,drone=false,kind,rock=false,hybrid=false,first
 return (f,l)=>{
   const {x,y,t,dt}=l
   const row=[]
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     const a=x+o.x,b=y+o.y
     if(o.sides===1&&o.radius===34){
       const h=t-body?.t,k=h<=6?.5**h:0
       const u=k?body.u*k+(1-k)*(a-body.x)/h:0
       const v=k?body.v*k+(1-k)*(b-body.y)/h:0
       body={x:a,y:b,t,u,v}
     }else if(o.sides===3&&o.radius===14)drone=true
     else if(o.sides===1&&(o.radius===18||o.radius===24)){
       const q={x:a,y:b,r:o.radius,u:0,v:0,born:t,steps:0}
       let cost=Infinity,best
       if(dt>0&&dt<=7)for(const z of prev){
         if(z.used||z.r!==q.r)continue
         const u=(a-z.x)/dt,v=(b-z.y)/dt,speed=norm(u,v)
         if(speed<6||speed>38)continue
         const error=z.steps?(u-z.u)**2+(v-z.v)**2:0
         if(error<cost&&error<110){cost=error;best=z}
       }
       if(best){
         best.used=true
         q.u=(a-best.x)/dt;q.v=(b-best.y)/dt
         q.born=best.born;q.steps=best.steps+1
         if(q.steps>=2){
           if(q.r===18)rock=true
           else hybrid=true
         }
       }
       row.push(q)
     }
   }
   prev=row
   if(!kind){
     if(rock)kind='Rocketeer'
     else if(hybrid&&drone)kind='Hybrid'
   }
   for(const q of row)if(q.steps&&(!first||q.born>=first.born)){
     const n=norm(q.u,q.v)
     first={...q,t,n}
   }
   return {kind,row,body,first}
 }
}
// A Hybrid round coasts down to its cruise speed while a Rocketeer
// round begins slower and receives additional thrust. Forecast a corridor
// for each body path after allowing the current command to coast in queue.
export function risks(l,row,p,delay){
 const scores=new Float64Array(9),one=new Float64Array(9)
 for(const q of row){
   const dx=q.x-l.x,dy=q.y-l.y
   if(!q.steps||dx*q.u+dy*q.v>0)continue
   const speed=norm(q.u,q.v)
   const r=(q.r+34+p.margin)**2
   one.fill(0)
   for(let h=delay+1;h<=32;h+=2){
     const {c}=steps[h],reach=steps[h-delay].travel
     const t=q.r===24?c+(h-c)*Math.min(1,13/speed):h+p.boost*Math.max(0,22-speed)*(h-c)/speed
     const ax=dx+q.u*t-l.ux*c,ay=dy+q.v*t-l.uy*c
     if(ax*ax+ay*ay>(165+reach)**2)continue
     for(let i=0;i<9;i++){
       const a=dirs[i],cost=((ax-a.x*reach)**2+(ay-a.y*reach)**2)/r
       if(cost<2)one[i]=Math.max(one[i],(2-cost)*(1-h/50)/(.25+cost))
     }
   }
   for(let i=0;i<9;i++)scores[i]+=one[i]
 }
 return scores
}
export function createLeeward(cfg,side,base){
 const edge=z*side/2,observe=watch(),filter=lagFilter()
 let tick,out,kind,changes=0,active=0,spin=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===tick)return out
   tick=f.tick
   const a=base(f),l=filter.observe(f),state=observe(f,l)
   const done=b=>out=filter.remember(l,b)
   const {body,row,first}=state
   kind=state.kind
   const p=cfg[kind]
   if(!p||!body||p.irregular&&!l.c.jitter)return done(a)
   const {x,y,t,ux,uy,c}=l
   const age=t-body.t
   if(age>85)return done(a)
   active++
   const u=body.u*.9**age,v=body.v*.9**age
   let rx=clip(body.x+coast(age)*body.u,edge)-x,ry=clip(body.y+coast(age)*body.v,edge)-y
   if(first&&age>6&&t-first.t<22){
     const dist=Math.max(400,norm(rx,ry))
     const dx=first.x-x,dy=first.y-y
     const h=Math.max(0,dist-norm(dx,dy))/first.n
     const mix=clip((age-6)/25)*p.hidden
     rx+=mix*(dx-first.u*h-rx);ry+=mix*(dy-first.v*h-ry)
   }
   const d=Math.max(1,norm(rx,ry)),nx=rx/d,ny=ry/d
   const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?0:2
   const slot=slots(l,{fixed,width:c.jitter?1.4:.76,sharp:1,center:p.center})[0]
   const delay=Math.round(fixed||l.mean)
   const danger=risks(l,row,p,delay)
   const wall=k=>Math.sign(k)*Math.max(0,(Math.abs(k)+145-edge)/145)
   const wx=wall(x),wy=wall(y),lateral=(nx*v-ny*u)/7
   spin=Math.sign((spin||1)*p.lock+p.cut*lateral+2*(wx*ny-wy*nx))||1
   const flight=first?t-first.born:30
   const sprint=flight>=6&&flight<=24?1:0
   const radial=3*clip((d-p.gap)/110)+p.sprint*sprint
   const slide=spin*p.slide*(1-sprint*p.straight)
   const mx=nx*radial-ny*slide+p.follow*u/6-2*wx+p.base*a.dx
   const my=ny*radial+nx*slide+p.follow*v/6-2*wy+p.base*a.dy+p.vertical*clip(ry/480)
   let best=-Infinity,move
   for(let i=0;i<9;i++){
     const dir=dirs[i],score=dir.x*mx+dir.y*my-p.avoid*danger[i]
     if(score>best){best=score;move=dir}
   }
   const result={...a,dx:move.dx,dy:move.dy}
   if(p.aim&&slot){
     const {h,g}=slot
     const eta=h+p.lead*Math.max(0,d-125)/18
     const dx=clip(x+rx+u*eta,edge)-x-ux*(h-1)*p.drift
     const dy=clip(y+ry+v*eta,edge)-y-uy*(h-1)*p.drift
     const angle=Math.atan2(dy,dx)+(Math.floor(t/8)%2?1:-1)*g*Math.PI/12
     result.aimX=.55*Math.cos(angle);result.aimY=.55*960/540*Math.sin(angle)
   }
   if(result.dx!==a.dx||result.dy!==a.dy||result.aimX!==a.aimX||result.aimY!==a.aimY)changes++
   return done(result)
 }
 act.leeward=()=>({kind:kind??null,changes,active})
 return act
}
