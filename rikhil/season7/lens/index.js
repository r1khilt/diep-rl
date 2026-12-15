import {z} from '../builds.js'
import {lagFilter} from '../drift/filter.js'
import {timing} from '../swell/clock.js'
import {release,geometry} from '../squint/vision.js'
import {compile} from '../intercept/network.js'
import {tracker,encode} from './source.js'
import {decide,defaults} from './policy.js'

// Record responses only when the actual delivered image has a body near
// the predicted crossing. Never use an estimated position as a label.
export function recorder(){
 const pending=[],rows=[]
 function observe(f,t){
   const enemy=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
   for(let i=pending.length-1;i>=0;i--){
     const q=pending[i]
     if(q.due>t)continue
     pending.splice(i,1)
     if(!enemy||t-q.due>2)continue
     const dx=f.gridX+enemy.x-q.tx,dy=f.gridY+enemy.y-q.ty
     const offset=dy*Math.cos(q.line)-dx*Math.sin(q.line)
     rows.push({x:q.input,offset,scale:q.scale,r:q.r,base:q.base,g:q.g,h:q.h,kind:q.kind})
   }
 }
 return {rows,observe,add:(t,g,input,kind)=>pending.push({...g,input,kind,due:t+g.h})}
}
export function slot(l,c){
 const q=release(l,c)
 if(q)return q
 if(l.active||l.c.jitter||l.c.half||l.c.offset!==2||l.c.points<4)return
 const g=l.c.times.indexOf(l.t%l.c.period)
 if(g>=0)return {g,delay:2,kind:'regular',certainty:1}
}
export function createLens({build,lens:p},side,base){
 if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Aurora')
 if(!['record','learned','coast'].includes(p.mode))throw Error('Invalid Lens mode')
 p={...defaults,...p}
 const edge=side*z/2,lag=lagFilter(),clock=timing(),watch=tracker(edge)
 const log=p.mode==='record'?recorder():null,crop=log&&tracker(edge,.65)
 const net=p.mode==='learned'?compile(p.net):null
 const previous=[]
 let last,command,active=0,changed=0,hidden=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   const a=base(f),l=lag.observe(f),{t}=l,c=clock.observe(f,t),s=watch(f,t)
   const masked=crop&&crop(f,t),when=slot(l,c)
   log?.observe(f,t)
   function predict(q,kind){
     if(!q)return
     q.ux=l.ux;q.uy=l.uy
     if(!when||t<25||!a.fire||q.d<110||q.d>1040)return
     const geo=geometry(q,when,a,edge,previous)
     geo.scale=3+.95*(geo.h-9*(1-.9**geo.h))+.55*Math.min(35,q.age)
     const input=encode(q,geo,edge)
     active++
     if(kind)hidden++
     if(log)log.add(t,geo,input,kind)
     else return {geo,probs:net?.(input)}
   }
   const shot=predict(s,s?.age?1:0)
   if(log&&masked?.age&&s&&!s.age)predict(masked,2)
   const out=!log&&s&&t>=25?decide(s,a,shot,l,p):a
   if(out!==a)changed++
   const m=Math.hypot(out.dx,out.dy)||1
   previous.unshift({t,dx:out.dx/m,dy:out.dy/m})
   if(previous.length>18)previous.pop()
   return command=clock.remember(t,lag.remember(l,out))
 }
 if(log||p.collect)act.sample=()=>({active,hidden,changed,rows:log?.rows})
 return act
}
