// Select a response from an observed opening. Keep the full pilot running
// through blind periods and whenever a larger trap or fan is identified.
import {associate,steer,opening,detector} from '../bramble/index.js'
import {z} from '../builds.js'
import {lagFilter,slots} from '../drift/filter.js'
const clip=(x,r)=>Math.max(-r,Math.min(r,x))
export function observer(){
  const special=detector('release')
  let hit=0,small=false,side=false,large=false,blocked=false,gaps=0,previous
  return (f,l)=>{
    if(blocked)return
    if(special(f)){blocked=true;return}
    const target=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    if(l.dt>1)gaps++
    let count=0
    for(const q of f.entities){
      if(q.self||q.color!==15||q===target)continue
      if(q.sides===1&&q.radius===7)small=true
      else if(q.sides===1&&q.radius===10)side=true
      else if(q.sides===3&&q.radius===15)large=true
      if(q.sides===3&&[12,15].includes(q.radius)){
        // A persistent triangle and at least one nearby release are needed.
        count++
        if(target&&Math.hypot(q.x-target.x,q.y-target.y)<170)hit++
      }
    }
    const active=count&&previous&&hit>=2&&gaps>=2
    previous=count
    if(!active)return
    return {signal:small&&large?'gunner':side?'auto':large?'large':'plain',
      cadence:l.c.half?'regular':'uneven',count,gaps}
  }
}
export function createTrellis(cfg,side,base,onFirst){
  const edge=side*z/2,read=observer(),filter=lagFilter()
  let prev,out,last,choice,head,old=[],spin=0,changes=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(prev===f.tick)return out
    prev=f.tick
    const a=base(f),l=filter.observe(f)
    const {x,y,ux,uy,dt,t,c}=l
    const done=cmd=>out=filter.remember(l,cmd)
    const evidence=read(f,l)
    let body
    const traps=[]
    for(const q of f.entities){
      if(q.self||q.color!==15)continue
      if(q.sides===3)traps.push({x:q.x,y:q.y,r:q.radius,wx:q.x+x,wy:q.y+y,u:0,v:0})
      if(q.sides===1&&q.radius===34)body=q
    }
    if(body){
      const h=t-last?.t,ax=x+body.x,ay=y+body.y
      const u=h>0&&h<=9?.42*last.u+.58*(ax-last.x)/h:0
      const v=h>0&&h<=9?.42*last.v+.58*(ay-last.y)/h:0
      last={x:ax,y:ay,u,v,t}
    }
    if(dt)associate(traps,old,dt,x,y)
    old=traps
    if(!evidence||!last||t-last.t>20||!a.fire)return done(a)
    const {u,v}=last,age=Math.min(12,t-last.t),rx=last.x+age*u-x,ry=last.y+age*v-y,d=Math.max(1,Math.hypot(rx,ry))
    if(!choice){
      const key=evidence.signal+'-'+evidence.cadence
      const code=cfg.fixed??cfg.map?.[key]??'Keep'
      choice={key,code,t}
      onFirst?.({key,t,d,age,vx:u,vy:v,ux,uy,x,y,rx,ry,edge,evidence,traps})
      if(code!=='Keep'){
        head=cfg.actions[code]
        if(!head)throw Error('Unknown Trellis option')
      }
    }
    if(!head)return done(a)
    const p=head
    const wall=(ry*(x/edge)**5-rx*(y/edge)**5)/d
    spin=Math.sign((spin||1)*.7+wall*2+(rx*v-ry*u)/d*p.bias/7)||1
    const result=p.still?{...a}:steer(p,{x,y,ux,uy,edge,rx,ry,d,u,v,spin},a,traps)
    if(p.aim){
      const fixed=c.half?(c.offset===2?2:4):undefined
      const ranked=slots(l,{sharp:1,width:c.half?.55:1.4,center:p.center,fixed})
      if(ranked.length){
        const {h,g}=ranked[0]
        const lead=h+p.lead*Math.max(0,d-110)/18
        const dx=clip(last.x+(lead+age)*u,edge)-x-ux*(h-1)*p.drift
        const dy=clip(last.y+(lead+age)*v,edge)-y-uy*(h-1)*p.drift
        const sign=Math.floor(t/8)%2?1:-1
        const theta=Math.atan2(dy,dx)+sign*g*Math.PI/12+opening(dx,dy,traps,h,p.open)
        result.aimX=.55*Math.cos(theta);result.aimY=.55*960/540*Math.sin(theta)
      }
    }
    if(result.dx!==a.dx||result.dy!==a.dy||result.aimX!==a.aimX||result.aimY!==a.aimY)changes++
    return done(result)
  }
  act.sample=()=>({choice,changes})
  return act
}
