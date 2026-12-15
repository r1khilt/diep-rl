import {clock,release} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
// Infer the distribution of input-to-release intervals from rounded images.
// A command can remain active through missed frames. More than one earlier
// command may explain the same visible pair, so apportion a soft vote.
export function bearing(edge){
  const timer=clock(),memory=[],mass=new Float64Array(15)
  let previous,state,body,total=0
  const observe=f=>{
    const s=state=timer.observe(f),{x,y,t,ux,uy}=s
    const q=release(f,ux,uy)
    const b=f.entities.find(r=>!r.self&&r.color===15&&r.radius===34&&r.sides===1)
    if(b){
      const px=x+b.x,py=y+b.y,h=t-body?.t,r=h<=8?.62**h:0
      body={x:px,y:py,t,u:r?r*body.u+(1-r)*(px-body.x)/h:0,v:r?r*body.v+(1-r)*(py-body.y)/h:0}
    }
    if(q){
      let weight=0
      for(const cmd of memory){
        cmd.w=0
        const h=t-cmd.t
        if(h<2||h>16)continue
        const angle=Math.atan2(cmd.y-y+uy,cmd.x-x+ux)
        const e=Math.atan2(Math.sin(angle-q.angle),Math.cos(angle-q.angle))
        const width=.032+.008*Math.min(5,s.dt)
        cmd.w=Math.exp(-.5*(e/width)**2)
        weight+=cmd.w
      }
      if(weight>.17){
        for(let i=0;i<15;i++)mass[i]*=.968
        total=.968*total+1
        for(const cmd of memory)if(cmd.w)mass[t-cmd.t-2]+=cmd.w/weight
      }
    }
    previous=s
    return [s.context[4],s.context[5],s.context[7],Math.max(...mass)/(1+total)]
  }
  const remember=a=>{
    const s=state
    if(a.fire)memory.push({t:s.t,x:s.x+a.aimX*960,y:s.y+a.aimY*540})
    while(memory.length&&s.t-memory[0].t>=16)memory.shift()
    return timer.remember(s,a)
  }
  const align=(a,lead,sharp)=>{
    if(!body||!previous||state.t-body.t>4||state.c.points<3)return a
    const weights=Array.from(mass,(v,i)=>((v+3*state.mass[i+2])/(3+total))**sharp)
    return optimize({spin:0,noise:1.25,min:.001,stay:.17,center:1.6,lead},state,body,a,edge,weights,{shift:true})
  }
  return {observe,remember,align}
}
