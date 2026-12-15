import {narrow} from './narrow.js'
import {clock} from './clock.js'
import {predict} from './tree.js'
import {z} from '../builds.js'
import {flight} from '../ballast/index.js'
import {slots} from '../drift/filter.js'
const clamp=(x,d)=>Math.max(-d,Math.min(d,x))
const step=Math.PI/12
const dist=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y)))
// Each candidate bearing aims a single barrel at the predicted intercept
// or lies between two such bearings. Score every plausible release under
// that same bearing, including the other wing when the target is close.
export function optimize(p,s,b,a,edge,weights,forecast,level=5){
 const slotsNow=slots(s,{center:1,sharp:1})
 const d=Math.hypot(b.x-s.x,b.y-s.y),base=Math.atan2(a.aimY*540,a.aimX*960)
 const mx=Math.max(...slotsNow.map(q=>weights[q.h-2]))
 if(mx<p.min)return a
 const candidates=[base],directions=[]
 const spin=p.spin===0?0:Math.floor(s.t/p.spin)%2?1:-1
 const total=flight(d,level)
 for(const {g,h} of slotsNow){
   let mass=weights[h-2]
   if(mass<mx*.06)continue
   if(g===0)mass*=p.center
   const eta=Math.min(15,s.t-b.t)+(h-1)+total*p.lead
   const plain={x:b.x+eta*b.u,y:b.y+eta*b.v}
   const goal=forecast?.project?forecast.project(h-1+total,plain):plain
   const dx=clamp(goal.x,edge)-s.x-s.ux*(h-1)
   const dy=clamp(goal.y,edge)-s.y-s.uy*(h-1)
   const bearing=Math.atan2(dy,dx)
   for(const sign of g?[1,-1]:[0]){
     let theta=bearing+sign*g*step
     // A mouse position is encoded from the current camera. Account for
     // our own expected lateral displacement before the command arrives.
     if(forecast?.shift){
       const perpendicular=s.uy*Math.cos(theta)-s.ux*Math.sin(theta)
       theta+=Math.asin(clamp((h-1)*perpendicular/(.55*960),1))
     }
     directions.push({theta,mass})
     if(!spin||!sign||sign===spin)candidates.push(theta)
   }
 }
 const sigma=Math.atan2(43+total*p.noise,Math.max(90,d))
 const n=candidates.length
 for(let i=1;i<n;i++)for(let j=1;j<i;j++){
  const u=candidates[i],v=candidates[j]
  if(dist(u,v)<.41)candidates.push(u+.5*Math.atan2(Math.sin(v-u),Math.cos(v-u)))
 }
 let best=-Infinity,choice
 for(const angle of candidates){
   let value=p.stay*mx*Math.cos(angle-base)
   for(const {theta,mass} of directions){
     const e=dist(angle,theta)/sigma
     if(e<3)value+=mass*Math.exp(-.5*e*e)
   }
   if(value>best){best=value;choice=angle}
 }
 if(choice===base||dist(choice,base)<.02)return a
 return {...a,aimX:.55*Math.cos(choice),aimY:.55*960/540*Math.sin(choice)}
}
export function createKittiwake(model,side,base){
 const gate=model.narrow?narrow():null
 const timer=clock(),edge=z*side/2
 const stats={changes:0,first:null,mode:null}
 let b,last,out,seen=0,special=false,four=false
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return out
   last=f.tick
   const a=base(f),s=timer.observe(f),decision=gate?.(f)
   const finish=q=>out=timer.remember(s,q)
   let body,light=0
   for(const o of f.entities){
    if(o.self||o.color!==15)continue
    if(o.sides===1&&o.radius===34)body=o
    else if(o.sides===1&&[7,9,10,14].includes(o.radius))light++
    else if(o.sides!==1&&!(o.sides===3&&o.radius===15)||o.radius>=24)special=true
   }
   if(light>=2)seen++
   if(body){
     const x=s.x+body.x,y=s.y+body.y,h=s.t-b?.t,k=h<=8?.68**h:0
     b={x,y,t:s.t,u:k?k*b.u+(1-k)*(x-b.x)/h:0,v:k?k*b.v+(1-k)*(y-b.y)/h:0}
   }
   if(s.dt===4)four=true
   const mode=s.half?'sampled':s.irregular&&s.peak>=5?'burst':null
   if(model.strict&&mode==='burst'&&!four)return finish(a)
   if(gate&&!decision||!mode||special||seen<3||!b||s.t-b.t>18||s.c.points<4||s.t<36||!a.fire)return finish(a)
   const p=model.routes?.[mode]??model.rule
   if(!p)return finish(a)
   const weights=(model.drift||decision==='drift')?s.mass.slice(2):predict(model.tree,s.context)
   const action=optimize(p,s,b,a,edge,weights)
   if(action!==a){stats.changes++;stats.first??=last;stats.mode=mode}
   return finish(action)
 }
 act.report=()=>stats
 return act
}
