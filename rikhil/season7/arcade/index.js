import {lagFilter} from '../drift/filter.js'
import {fan} from '../prismarc/index.js'
import {sensor} from '../sextant/sense.js'
import {z} from '../builds.js'
import {timing} from '../swell/clock.js'
import {rad} from '../breakwater/fan.js'
const clip=v=>Math.max(-1,Math.min(1,v))
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
export function aim(s,l,slot,a,bias){
 const {x,y,d,rx,ry,ux,uy,vx,vy}=s
 const {t,c}=l
 const span=Math.max(0,d-130)/18
 const rows=[]
 for(let h=2;h<=14;h++){
   const g=c.times.indexOf((t+h+c.period-c.offset)%c.period)
   if(g<0)continue
   if(c.half&&(!slot?.active||h!==slot.delay))continue
   const lead=h+span*bias
   const theta=Math.atan2(ry+lead*vy-uy*(h-1),rx+lead*vx-ux*(h-1))
   const mass=c.half?1:(l.mass[h]+.65*(l.mass[h-1]||0)+.32*(l.mass[h-2]||0))*(g?.6:1)
   rows.push({theta,g,mass})
 }
 if(!rows.length)return a
 let best=-1,angle
 const prev=Math.atan2(a.aimY*540,a.aimX*960)
 for(const row of rows)for(const sign of [-1,1]){
   const v=row.theta+sign*row.g*rad
   let score=.008*Math.cos(v-prev)
   for(const q of rows){
     const miss=(Math.abs(wrap(v-q.theta))-q.g*rad)*d
     score+=q.mass*Math.exp(-.5*(miss/54)**2)
   }
   if(score>best){best=score;angle=v}
 }
 return {...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}
export const names=['Keep','Align','Rush','Weave']
export function choose(model,x){
 if(!model)return 0
 const q=model.w.map(w=>w.reduce((s,v,i)=>s+v*x[i],0))
 const scores=[model.margin,...q]
 return scores.indexOf(Math.max(...scores))
}
export function createArcade(p,side,base){
 const watch=fan(),lag=lagFilter(),clock=timing(),read=sensor(side*z/2)
 let last,out,mirror=false,choice,seen=0
 const avg=[0,0,0,0,0],stats={decision:null,changes:0}
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   const a=base(f),l=lag.observe(f),s=read(f,l),slot=clock.observe(f,l.t)
   mirror||=watch(f)
   const done=q=>{
     if(q!==a)stats.changes++
     return out=clock.remember(l.t,lag.remember(l,q))
   }
   if(!s||s.age>12||s.d<80||s.d>980||!a.fire)return done(a)
   const {nx,ny,vx,vy,d,ux,uy,t}=s
   const v=nx*vx+ny*vy,u=nx*vy-ny*vx
   const x0=[(d-475)/300,v/6,Math.abs(u)/5,(nx*ux+ny*uy)/5,(s.shots.length-10)/14]
   seen++
   for(let i=0;i<avg.length;i++)avg[i]+=(x0[i]-avg[i])/Math.min(24,seen)
   if(choice===undefined&&mirror&&t>=80&&seen>=8&&s.gapped>=2){
     const x=[1,l.c.half?1:-1,clip((l.c.offset-4)/4),clip((l.mean-5)/3),
       s.gapped/(s.full+s.gapped),clip((1-f.healthFraction)*4),...avg.map(clip),...x0.map(clip)]
     stats.decision={t,x}
     choice=p.fixed??choose(p,x)
   }
   if(!choice)return done(a)
   if(choice===1)return done(aim(s,l,slot,a,.48))
   const rush=choice===2
   const lateral=rush?.12:1.25
   const drive=clip((d-(rush?75:370))/110)
   const spin=rush?(Math.sign(u)||1):(Math.floor((t-stats.decision.t)/32)%2?1:-1)
   const axis=(val,b)=>Math.abs(val)<.26?b:Math.sign(val)
   const dx=axis(nx*drive-ny*lateral*spin+vx*.11+a.dx*.32,a.dx)
   const dy=axis(ny*drive+nx*lateral*spin+vy*.11+a.dy*.32,a.dy)
   return done({...a,dx,dy})
 }
 act.sample=()=>stats
 return act
}
