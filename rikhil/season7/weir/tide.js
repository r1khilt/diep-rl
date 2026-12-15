import {classify} from '../surge/breach.js'
import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const wrap=q=>Math.atan2(Math.sin(q),Math.cos(q))
export function select(model,x){
 const gain=model.w.map(w=>w.reduce((v,b,j)=>v+b*x[j],0))
 const scores=[model.threshold,...gain]
 return scores.indexOf(Math.max(...scores))
}
export const delays=[0,4.5,7.8,10]
export function createTide(p,side,base){
 const detect=classify(),edge=side*z/2,filter=lagFilter()
 let last,out,b,largest=0,spin,count=0,singles=0,wide=0,lag=0,id
 const stats={kind:null,at:null,changed:0,seen:0}
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   const a=base(f),kind=detect(f),l=filter.observe(f)
   const done=q=>out=filter.remember(l,q)
   const {t,dt,x,y,ux,uy}=l
   largest=Math.max(largest,dt)
   if(p.learned&&id===undefined){
     count++
     if(dt===1)singles++
     if(dt>2)wide++
     lag+=l.mean
   }
   const body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
   if(body){
     const u=x+body.x,v=y+body.y,h=t-b?.t
     const k=h<=8?.55**h:0
     b={x:u,y:v,t,vx:k?k*b.vx+(1-k)*(u-b.x)/h:0,vy:k?k*b.vy+(1-k)*(v-b.y)/h:0}
   }
   if(kind!=='Gunner')return done(a)
   stats.kind=kind;stats.at??=last
   if(largest<5||!b||!a.fire)return done(a)
   const age=t-b.t
   if(age>125)return done(a)
   stats.seen++
   if(p.learned){
     if(id===undefined){
       if(count<36||t<70)return done(a)
       const x=[1,clip((largest-6)/4),clip(5*(singles/count-.5)),clip(6*(wide/count-.2)),
        clip((l.mean-5)/2),clip((lag/count-5)/2),clip((l.c.offset-6)/4),
        clip((t/count-1.9)*2),clip((l.matches/count-.2)*4),clip((f.healthFraction-.75)*3)]
       stats.x=x
       stats.pick=id=p.fixed??select(p,x)
     }
     if(!id)return done(a)
   }
   if(p.keep)return done(a)
   const h=Math.min(age,16)
   const rx=clip(b.x+b.vx*h,edge)-x,ry=clip(b.y+b.vy*h,edge)-y
   const d=Math.max(1,Math.hypot(rx,ry))
   const nx=rx/d,ny=ry/d
   let q=a
   if(p.move){
     spin??=Math.sign(rx)||1
     const sign=Math.floor(t/p.turn)%2?1:-1
     const xside=Math.abs(rx)>130?Math.sign(rx):spin
     const mx=clip((rx-p.gap*xside)/140)+p.swing*sign+p.hold*a.dx
     const my=p.vertical*clip((ry+p.look*b.vy)/180)+p.hold*a.dy
     const angle=Math.round(Math.atan2(my,mx)*4/Math.PI)*Math.PI/4
     q={...a,dx:Math.round(Math.cos(angle))||0,dy:Math.round(Math.sin(angle))||0}
   }
   if(p.aim){
     const when=slots(l,{fixed:p.learned?delays[id]:p.delay,width:1.6,center:p.center,sharp:1})[0]
     if(when){
       const {h,g}=when
       const eta=h+p.lead*Math.max(0,d-135)/18
       const principal=Math.atan2(ry+b.vy*eta-uy*(h-1),rx+b.vx*eta-ux*(h-1))
       const prev=Math.atan2(a.aimY*540,a.aimX*960)
       const side=p.wing===0?(Math.floor(t/8)%2?1:-1):p.wing
       const angle=principal+side*g*Math.PI/12*p.stack
       if(Math.abs(wrap(angle-prev))>.02)q={...q,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
     }
   }
   if(q!==a)stats.changed++
   return done(q)
 }
 act.sample=()=>stats
 return act
}
