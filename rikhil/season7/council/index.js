import assert from 'node:assert/strict'
import {z} from '../builds.js'
export const gate=32
// A decision uses only frames actually delivered through the prefix.
export function observe(side){
 const edge=side*z/2
 let start,last,body,seen=0,gaps=0,peak=0,count=0,near=1e4,red=0,blue=0
 const bins=Array(16).fill(0)
 return f=>{
  const t=f.tick,x=f.gridX,y=f.gridY
  start??={x,y,t}
  const dt=last?t-last.t:1
  if(dt>1)gaps++
  peak=Math.max(peak,dt);count++
  const u=last?(x-last.x)/dt:0,v=last?(y-last.y)/dt:0
  last={x,y,t}
  let n=0,close=0,b=0
  for(const q of f.entities){
   if(q.self)continue
   if(q.color===2){b++;continue}
   if(q.color!==15)continue
   if((q.sides===1&&q.radius===34)||(q.sides===4&&q.radius===31)){
    const X=x+q.x,Y=y+q.y,h=t-body?.t
    body={x:X,y:Y,t,u:h>0?(X-body.x)/h:0,v:h>0?(Y-body.y)/h:0}
    seen++;bins[0]=q.sides;continue
   }
   n++
   const d=Math.hypot(q.x,q.y)
   if(d<180)close++
   near=Math.min(near,d)
   const j=q.sides!==1?1:q.radius<9?2:q.radius<=17?q.radius-6:q.radius<=22?12:q.radius<=27?13:q.radius<=36?14:15
   bins[j]++
  }
  red=Math.max(red,n);blue=Math.max(blue,b)
  const dx=body?body.x-x:0,dy=body?body.y-y:0,d=Math.hypot(dx,dy)||1
  const dot=(a,b)=>(a*dx+b*dy)/d,cross=(a,b)=>Math.abs(a*dy-b*dx)/d
  const bx=body?.u??0,by=body?.v??0
  return [f.healthFraction,seen/count,count,gaps,peak,near,n,close,red,blue,b,
   Math.abs(x)/edge,Math.abs(y)/edge,Math.abs(x-start.x),Math.abs(y-start.y),
   Math.abs(dx),Math.abs(dy),d,dot(u,v),cross(u,v),dot(bx,by),cross(bx,by),
   dot(bx-u,by-v),cross(bx-u,by-v),body?t-body.t:99,...bins].map(v=>+v.toFixed(4))
 }
}
export function margin(trees,x){
 let sum=0
 for(let tree of trees){
  while(Array.isArray(tree))tree=x[tree[0]]<=tree[1]?tree[2]:tree[3]
  sum+=tree
 }
 return sum/trees.length
}
export function choose(model,x){
 let pick=0,best=model.threshold
 for(const [i,trees] of model.forest.entries()){
  const m=margin(trees,x)
  if(m>best){best=m;pick=i+1}
 }
 return pick
}
// Warm mode replays observed frames into a fresh pilot. Its speculative
// outputs are discarded. Every training branch executes this same code.
export function council(pilots,side,create,rule,warm=true){
 const history=[]
 for(const w of pilots)assert.deepEqual(w.build,pilots[0].build)
 const read=observe(side)
 let act=create(pilots[0],side),last,out,decision
 const play=f=>{
  if(!f?.alive)return act(f)
  if(last===f.tick)return out
  last=f.tick
  if(!decision){
   const x=read(f)
   if(f.tick>=gate){
    const id=typeof rule==='number'?rule:choose(rule,x)
    decision={x,id,t:f.tick}
    if(id){
     act=create(pilots[id],side)
     for(const frame of history)act(frame)
    }
    history.length=0
   }else if(warm)history.push(f)
  }
  return out=act(f)
 }
 play.decision=()=>decision
 return play
}
