// Maintain predictions on a per-escort track. Credit each motion model
// only when the same visible object is matched near the prediction date.
import {calibrator,groupAt} from '../phase/lock.js'
import {flight} from '../ballast/index.js'
const dist=Math.hypot
const clamp=x=>Math.max(-1,Math.min(1,x))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
function predictions(q,h,px,py){
  const drag=9*(1-.9**h)
  const x=q.x+drag*q.u,y=q.y+drag*q.v
  const r=Math.max(1,dist(px-x,py-y))
  const step=Math.min(.86,(h-drag)*12/r)
  return [[x,y],[q.x+h*q.u,q.y+h*q.v],[x+step*(px-x),y+step*(py-y)]]
}
export function history(){
  let prev=[],t,updates=0
  const costs=[.45,.55,.65]
  function see(f,units){
    const dt=f.tick-t
    t=f.tick
    const row=units.map(o=>({x:f.gridX+o.x,y:f.gridY+o.y,u:0,v:0,n:1,pending:[]}))
    const links=[]
    if(dt<=7)for(const q of row)for(const b of prev){
      const e=dist(q.x-b.x-dt*b.u,q.y-b.y-dt*b.v)
      if(e<6+dt*(b.n>1?10:20))links.push({q,b,e})
    }
    links.sort((a,b)=>a.e-b.e)
    for(const {q,b} of links){
      if(b.used||q.n>1)continue
      b.used=true;q.n=b.n+1
      const mix=b.n===1?1:1-.3**dt
      q.u=b.u+mix*((q.x-b.x)/dt-b.u)
      q.v=b.v+mix*((q.y-b.y)/dt-b.v)
      q.due=b.due
      for(const item of b.pending){
        if(t<item.t){q.pending.push(item);continue}
        if(t>item.t+2)continue
        updates++
        item.future.forEach(([x,y],i)=>{
          const miss=dist(x-q.x,y-q.y)
          costs[i]=.962*costs[i]+.038*Math.min(2,miss/48)
        })
      }
    }
    prev=row
    return row
  }
  function project(q,h,px,py,learn){
    const future=predictions(q,h,px,py)
    if(!q.due||q.due<=t){
      q.pending.push({t:t+h,future})
      q.due=t+4
    }
    const scores=learn?costs.map(c=>Math.exp(-9*c)):[1,0,0]
    let x=0,y=0,s=0
    for(const [i,w] of scores.entries()){s+=w;x+=future[i][0]*w;y+=future[i][1]*w}
    return {x:x/s,y:y/s}
  }
  return {see,project,stats:()=>({updates,costs:costs.slice()})}
}
export function braid(p,level){
  const clock=calibrator(),tracks=history()
  let prev,locked=false,last,first,out,changed=0,continuous=true
  const act=(f,a)=>{
    if(!f?.alive)return a
    if(last===f.tick)return out
    const t=f.tick-(first??=f.tick),dt=f.tick-last
    if(last!==undefined&&dt!==1)continuous=false
    last=f.tick;out=a
    const shots=[],units=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x*o.x+o.y*o.y<73**2)shots.push(o)
      if(o.color!==15)continue
      if(o.sides===4&&o.radius===31)body=o
      if(o.sides===1&&o.radius===17)units.push(o)
    }
    if(body&&units.length)locked=true
    const phase=clock.observe(t,shots),row=tracks.see(f,units)
    const ux=prev?(f.gridX-prev.x)/dt:0,uy=prev?(f.gridY-prev.y)/dt:0
    prev={x:f.gridX,y:f.gridY}
    const finish=action=>out=clock.remember(t,action)
    if(!locked||!a.fire||!body||!row.length||(!continuous&&p.full))return finish(a)
    const d=dist(body.x,body.y),lag=Math.round(phase.delay),targets=[]
    for(const q of row){
      if(q.n<2)continue
      const r=dist(q.x-f.gridX,q.y-f.gridY)
      if(r>550)continue
      const h=Math.round(lag+flight(r,level))
      const impact=tracks.project(q,h,f.gridX+ux*h,f.gridY+uy*h,p.learn)
      const x=impact.x-f.gridX-ux*(lag-1),y=impact.y-f.gridY-uy*(lag-1)
      targets.push({x,y,r:dist(x,y),angle:Math.atan2(y,x)})
    }
    if(t<p.start||d<p.range||targets.length<p.min)return finish(a)
    const wing=groupAt(phase,t,{center:1})*Math.PI/12
    const original=Math.atan2(a.aimY*540,a.aimX*960)
    let best=-Infinity,choice
    for(const q of targets){
      if(q.r>p.reach||q.r<42)continue
      let count=0
      for(const b of targets){
        const error=wrap(q.angle-b.angle)
        if(Math.abs(error)<.5)count+=1/(1+(error*b.r/p.width)**2)
      }
      if(count<p.mass)continue
      const side=Math.sign(wrap(q.angle-original))||1
      const aim=q.angle-side*wing
      const value=count-p.near*q.r/320-.15*Math.abs(wrap(aim-original))
      if(value>best){best=value;choice=aim}
    }
    if(choice===undefined)return finish(a)
    changed++
    return finish({...a,aimX:.55*Math.cos(choice),aimY:.55*960/540*Math.sin(choice)})
  }
  act.usage=()=>changed
  act.stats=tracks.stats
  return act
}
