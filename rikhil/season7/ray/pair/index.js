import {calibrator} from '../../phase/lock.js'
import {flight} from '../../ballast/index.js'
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Change the wing carrying the original pilot's bearing so the other wing
// crosses an escort or its projectile. Compensate for one tick of camera drift.
export function paired(p,pilot){
 const clock=calibrator()
 let old=[],first,prev,last,out,blocked=false,locked=false,target,changes=0
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(last===f.tick)return out
   if(last!==undefined&&last+1!==f.tick)blocked=true
   last=f.tick
   const a=out=pilot(f)
   if(blocked)return a
   const t=f.tick-(first??=f.tick),x=f.gridX,y=f.gridY,u=prev?x-prev.x:0,v=prev?y-prev.y:0
   prev={x,y}
   const own=[],objects=[]
   let b,unit=false
   for(const q of f.entities){
     if(q.self)continue
     if(q.color===2&&q.sides===1&&(q.radius===10||q.radius===14)&&(q.x+u)**2+(q.y+v)**2<71**2)
       own.push({x:q.x+u,y:q.y+v,radius:q.radius})
     if(q.color!==15)continue
     if(q.radius===31&&q.sides===4)b=q
     if(q.sides===1&&(q.radius===17||q.radius===9&&p.shot)){
       if(q.radius===17)unit=true
       objects.push({x:x+q.x,y:y+q.y,r:q.radius,u:0,v:0,n:0})
     }
   }
   const c=clock.observe(t,own),g=c.times.indexOf((t+2-c.offset+c.period)%c.period)
   if(b){
     const h=t-target?.t,px=x+b.x,py=y+b.y
     target={x:px,y:py,t,u:h<=6?.75*target.u+.25*(px-target.x)/h:0,v:h<=6?.75*target.v+.25*(py-target.y)/h:0}
     if(unit)locked=true
   }
   if(!locked)return a
   for(const o of old){
     let e=o.n?100:o.r===9?1024:400,match
     for(const q of objects){
       if(q.n||q.r!==o.r)continue
       const d=(o.x+o.u-q.x)**2+(o.y+o.v-q.y)**2
       if(d<e){e=d;match=q}
     }
     if(match){
       const w=o.n?.5:0
       match.u=w*o.u+(1-w)*(match.x-o.x)
       match.v=w*o.v+(1-w)*(match.y-o.y)
       match.n=o.n+1
     }
   }
   old=objects.sort((a,b)=>b.n-a.n)
   if(!a.fire||c.points<4||g<1||g>p.wings||t-target.t>p.age)return a
   const dx=target.x-x-u,dy=target.y-y-v,d=Math.hypot(dx,dy),h=flight(d,2)*.7
   const theta=Math.atan2(dy+target.v*(h+t-target.t),dx+target.u*(h+t-target.t))
   const base=Math.atan2(a.aimY*540-v,a.aimX*960-u)
   const sign=Math.sign(wrap(base-theta))||1
   const primary=base-sign*g*Math.PI/12
   if(Math.abs(wrap(primary-theta))>p.tolerance)return a
   const arc=sign*g*Math.PI/6
   const plus=primary+arc,minus=primary-arc
   let delta=0
   for(const q of objects){
     const bullet=q.r===9,rx=q.x-x-u,ry=q.y-y-v
     const r=Math.hypot(rx,ry)
     if(r>p.range||r<20||bullet&&!q.n)continue
     const eta=flight(r,2)
     const step=bullet?eta*.6:9*(1-.9**eta)+p.lead*(eta-9*(1-.9**eta))
     const tx=rx+q.u*step,ty=ry+q.v*step
     const score=angle=>{
       if(tx*Math.cos(angle)+ty*Math.sin(angle)<0)return 0
       const e=(tx*Math.sin(angle)-ty*Math.cos(angle))/(bullet?21:30+eta*.6)
       return 1/(1+e*e)
     }
     delta+=(score(minus)-score(plus))*(bullet?p.shot:1)/(1+r/260)
   }
   if(delta<=p.margin)return a
   const angle=base-arc
   changes++
   return out={...a,aimX:(528*Math.cos(angle)+u)/960,aimY:(528*Math.sin(angle)+v)/540}
 }
 act.usage=()=>changes
 return act
}
