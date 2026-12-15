// Camera coordinates only. The two velocity estimates deliberately differ
// in smoothing so the predictor can see turns and an exit behind an edge.
import {z} from '../builds.js'
import {classify} from '../surge/breach.js'
const cap=(x,r)=>Math.max(-r,Math.min(r,x))
const clip=x=>Math.round(cap(x,3)*200)/200
export const angles=[0,12,24,36,48,60]
export const width=24,token=12,count=8
export function tracker(side){
 const edge=side*z/2,identify=classify()
 let last,body,old=[],first,missing=0,steps=0,gaps=0
 return f=>{
   const x=f.gridX,y=f.gridY,t=f.tick,dt=last?t-last.t:1
   first??=t
   if(last){steps++;if(dt>1)gaps++}
   const ux=last?(x-last.x)/dt:0,uy=last?(y-last.y)/dt:0
   last={x,y,t}
   const kind=identify(f)
   const row=[],traps=[]
   let seen=false
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides===1&&o.radius===34){
       seen=true
       const a=x+o.x,b=y+o.y,h=body?t-body.t:Infinity
       const du=h<=10?(a-body.x)/h:0,dv=h<=10?(b-body.y)/h:0
       const w=h<=10?.7**h:0
       body={x:a,y:b,t,du,dv,u:w*(body?.u??0)+(1-w)*du,v:w*(body?.v??0)+(1-w)*dv}
     }
     if(o.sides===3&&o.radius===15)traps.push(o)
     if(o.sides!==1||o.radius!==7)continue
     const a=x+o.x,b=y+o.y
     let best=(Math.min(dt,6)*36)**2,prev
     for(const q of old){
       if(q.used)continue
       const loss=(a-q.x-q.u*dt)**2+(b-q.y-q.v*dt)**2
       if(loss<best){prev=q;best=loss}
     }
     const u=prev?(a-prev.x)/dt:0,v=prev?(b-prev.y)/dt:0
     const speed=Math.hypot(u,v)
     if(prev)prev.used=true
     const reliable=speed>6&&speed<33
     const n=reliable?1+prev.n:0
     const d=Math.hypot(o.x,o.y)
     row.push({x:a,y:b,u,v,n,d,rx:o.x,ry:o.y,speed,order:(reliable?1000:0)+d})
   }
   old=row
   if(!seen)missing+=dt
   else missing=0
   const age=body?t-body.t:500,known=age<=128
   const shots=row.filter(q=>q.n)
   let sx=0,sy=0,wx=0,wy=0,sum=0
   for(const q of shots){
     const w=1+Math.min(3,q.n)
     const h=cap((720-q.d)/q.speed,36)
     sx+=w*(q.rx-h*q.u);sy+=w*(q.ry-h*q.v)
     wx+=w*q.u;wy+=w*q.v;sum+=w
   }
   const mean=v=>v/Math.max(1,sum)
   const rx=known?body.x-x:mean(sx),ry=known?body.y-y:mean(sy)
   const u=known?body.u:0,v=known?body.v:0
   const a=x+rx,b=y+ry
   const h=[rx/700,ry/600,u/6,v/6,ux/6,uy/6,
     known?body.du/6:0,known?body.dv/6:0,
     x/edge,y/edge,mean(sx)/700,mean(sy)/600,mean(wx)/20,mean(wy)/20,
     +seen,+known,Math.min(1,age/64),Math.min(1,dt/8),Math.min(1,(t-first)/200),
     row.length/12,shots.length/8,traps.length/8,(edge-Math.abs(a))/440,(edge-Math.abs(b))/440].map(clip)
   const tokens=row.slice().sort((a,b)=>b.order-a.order).slice(0,count).map(q=>[
     q.rx/700,q.ry/600,q.u/20,q.v/20,(q.x-a)/500,(q.y-b)/500,
     (q.rx-q.u*15)/700,(q.ry-q.v*15)/600,q.speed/22,Math.min(q.n,4)/4,q.d/700,1].map(clip))
   return {x,y,t,ux,uy,u,v,a,b,seen,known,age,h,tokens,kind,gaps,steps,missing,shots,edge,body}
 }
}
