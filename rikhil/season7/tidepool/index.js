import {allow,support,early} from './gate.js'
import {createReef} from '../harbor/reef/index.js'
import {shot} from '../phase/lock.js'
const rule={routes:{burst:{side:1,mix:1,lead:.4}}}
const clamp=(x,d)=>Math.max(-d,Math.min(d,x))
export function timing(){
 const commands=[],gaps=Array(10).fill(0),angle=Array(12).fill(0),motion=Array(12).fill(0)
 let prev,v,n=0,firstMotion=0,shots=0
 function observe(f){
  const {gridX:x,gridY:y,tick:t}=f
  if(!prev){prev={x,y,t};return}
  const dt=t-prev.t
  if(dt<=0)return
  const ux=(x-prev.x)/dt,uy=(y-prev.y)/dt
  n++
  gaps[Math.min(dt,9)]++
  if(!firstMotion&&(ux||uy))firstMotion=t
  const row=[]
  for(const o of f.entities)if(!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)){
   const a=o.x+ux,b=o.y+uy
   if(a*a+b*b<71**2)row.push({x:a,y:b,radius:o.radius})
  }
  const muzzle=shot(row)
  if(muzzle)shots++
  // Match displacement acceleration and observed release bearing against
  // a held command at each hypothetical lag.
  let j=0
  for(let h=1;h<=12;h++){
   while(j<commands.length&&commands[j].t>t-h)j++
   if(j===commands.length)break
   const a=commands[j]
   if(muzzle&&a.fire){
    const diff=muzzle.angle-Math.atan2(a.y-y+uy,a.x-x+ux)
    angle[h-1]+=Math.exp(-120*(1-Math.cos(diff)))
   }
   if(v&&dt<=4&&v.dt<=4){
    const k=(dt+v.dt)/2
    const ax=clamp((ux-v.ux)/k+.1*v.ux,1),ay=clamp((uy-v.uy)/k+.1*v.uy,1)
    motion[h-1]+=ax*a.dx+ay*a.dy
   }
  }
  prev={x,y,t};v={ux,uy,dt}
 }
 function remember(f,a){
  const mag=Math.hypot(a.dx,a.dy)||1
  commands.unshift({t:f.tick,dx:a.dx/mag,dy:a.dy/mag,fire:a.fire,x:f.gridX+a.aimX*960,y:f.gridY+a.aimY*540})
  if(commands.length>20)commands.pop()
 }
 const vec=()=>[n,firstMotion,shots,...gaps.slice(1),...angle,...motion].map(v=>Math.round(1000*v)/1000)
 return {observe,remember,vec}
}
export function createTidepool(p,side,base){
 const timer=timing()
 const decide=p.model?.early?early:p.model?.support?support:allow
 let plain,last,out
 const reef=createReef(rule,side,f=>plain=base(f))
 const stats={changes:0,proposals:0,first:null}
 if(p.record)stats.samples=[]
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   timer.observe(f)
   const proposal=reef(f)
   out=plain
   if(plain!==proposal){
    if(!stats.proposals++)stats.first=f.tick
    if(p.record&&(stats.proposals===1||stats.proposals%16===0))stats.samples.push([f.tick,...timer.vec()])
    if(p.force||p.model&&decide(p.model,timer.vec())){out=proposal;stats.changes++}
   }
   timer.remember(f,out)
   return out
 }
 act.sample=()=>stats
 return act
}
