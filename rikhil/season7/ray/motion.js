import {z} from '../builds.js'
import {flight} from '../ballast/index.js'
import {calibrator} from '../phase/lock.js'
const clamp=(x,k=1)=>Math.max(-k,Math.min(k,x))
export const horizons=[12,28,48]
export function sight(side){
 const edge=side*z/2+200*z,clock=calibrator()
 let previous,target,first,locked=false,blocked=false
 return f=>{
   const x=f.gridX,y=f.gridY,t=f.tick-(first??=f.tick)
   if(previous&&t!==previous.t+1)blocked=true
   if(blocked)return
   const u=previous?x-previous.x:0,v=previous?y-previous.y:0
   previous={x,y,t}
   let b,count=0
   const near=[],shots=[]
   for(const q of f.entities){
     if(q.self)continue
     if(q.color===15){
       if(q.radius===31&&q.sides===4)b=q
       if(q.radius===17&&q.sides===1)count++
     }
     if(q.color===2&&q.sides===1&&(q.radius===10||q.radius===14)){
       shots.push(q)
       if((q.x+u)**2+(q.y+v)**2<71**2)near.push({x:q.x+u,y:q.y+v,radius:q.radius})
     }
   }
   const c=clock.observe(t,near)
   if(!b)return
   if(count)locked=true
   const px=x+b.x,py=y+b.y,dt=t-target?.t
   const ok=dt<=4
   const vx=ok?(px-target.px)/dt:0,vy=ok?(py-target.py)/dt:0
   const mix=(a,k,field)=>ok?a+(target[field]-a)*k**dt:a
   target={t,px,py,fx:mix(vx,.6,'fx'),fy:mix(vy,.6,'fy'),sx:mix(vx,.93,'sx'),sy:mix(vy,.93,'sy')}
   if(!locked||!ok)return
   const {fx,fy,sx,sy}=target
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   let weight=0,rx=0,ry=0
   for(const q of shots){
     const a=q.x-b.x,k=q.y-b.y,w=Math.max(0,1-(a*a+k*k)/260**2)
     weight+=w;rx+=a*w;ry+=k*w
   }
   rx/=1+weight;ry/=1+weight
   const encode=(a,k,r,s,va,vk,sa,sk,ua,uk,ra,rk)=>{
     const sign=Math.sign(va)||Math.sign(r)||1
     const other=Math.sign(vk)||Math.sign(s)||1
     const feature=[Math.abs(va),sign*sa,Math.abs(vk),other*sk,sign*r,other*s,sign*ua,other*uk,
       edge-sign*a,edge-other*k,edge+sign*a,edge+other*k,d,edge,sign*ra,other*rk,weight,count,
       Math.hypot(va,vk),sign*(va-sa),other*(vk-sk),t]
     return {feature,sign}
   }
   const axes=[encode(px,py,nx,ny,fx,fy,sx,sy,u,v,rx,ry),encode(py,px,ny,nx,fy,fx,sy,sx,v,u,ry,rx)]
   const g=c.times.indexOf((t+2-c.offset+c.period)%c.period)
   return {t,axes,px,py,x,y,u,v,d,nx,ny,g,stable:c.points>=4,edge,fx,fy}
 }
}
export function evaluate(tree,x){
 let node=tree
 while(typeof node!=='number')node=x[node[0]]<=node[1]?node[2]:node[3]
 return node
}
export function predict(net,s,h){
 const k=h<=28?0:1,w=clamp((h-horizons[k])/(horizons[k+1]-horizons[k]))
 return s.axes.map(({feature,sign},i)=>{
   const base=i?s.py:s.px
   const value=j=>net[j].reduce((v,tree)=>v+evaluate(tree,feature),0)
   return clamp(base+sign*h*(value(k)*(1-w)+value(k+1)*w),s.edge)
 })
}
export function guided(p,side,base,net){
 const watch=sight(side)
 let last,out,count=0,peak=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   const a=out=base(f),s=watch(f)
   if(!s||!a.fire||!s.stable||s.d<p.range)return a
   peak=Math.max(.997*peak,Math.hypot(s.fx,s.fy))
   if(p.fast&&peak<p.fast)return a
   const {x,y,u,v,d,g}=s
   if(p.move){
     const [bx,by]=predict(net,s,48)
     const r=Math.max(1,Math.hypot(bx-x,by-y))
     const dx=a.dx+p.move*(bx-x)/r,dy=a.dy+p.move*(by-y)/r,q=.383*Math.hypot(dx,dy)
     out={...a,dx:Math.abs(dx)>q?Math.sign(dx):0,dy:Math.abs(dy)>q?Math.sign(dy):0}
   }
   if(g>=0&&g<=p.wings){
     let h=flight(d,2)+1
     let [tx,ty]=predict(net,s,h)
     if(p.iterate){
       h=flight(Math.hypot(tx-x,ty-y),2)+1
       ;[tx,ty]=predict(net,s,h)
     }
     if(p.linear){tx=s.px+s.fx*h*p.linear;ty=s.py+s.fy*h*p.linear}
     const theta=Math.atan2(ty-y-v,tx-x-u)
     const prior=Math.atan2(a.aimY*540,a.aimX*960)
     let target=theta+Math.sign(Math.sin(prior-theta)||1)*g*Math.PI/12
     target+=Math.asin(clamp((v*Math.cos(target)-u*Math.sin(target))/528))
     const delta=Math.atan2(Math.sin(target-prior),Math.cos(target-prior))
     if(Math.abs(delta)<=p.bound){
       const angle=prior+p.blend*delta
       out={...out,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
     }
   }
   if(out!==a)count++
   return out
 }
 act.usage=()=>count+(base.usage?.()??0)
 return act
}
