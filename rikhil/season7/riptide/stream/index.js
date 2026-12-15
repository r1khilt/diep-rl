// Camera-only Streamliner specialist for irregular delivery. Uses the
// fixed-delay branch of Drift's planning method, with independent movement
// and aim delay settings and a persistent contradiction check.
import {source} from '../../lookout/index.js'
import {calibrator} from '../../phase/lock.js'
import {z} from '../../builds.js'
import {steering} from './steer.js'
import {aim} from './aim.js'

const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export const defaults={fixed:8,width:1.45,lead:.42,extra:-1,self:1,stack:1,center:1.25,blend:.6,spin:8,
  move:0,gap:90,drive:3,orbit:.1,turn:37,bias:.5,guard:38,tail:60,range:710,
  min:4,queue:.8,danger:3,margin:15}

function command(x,y){
  const threshold=.3827*(Math.hypot(x,y)||1)
  return {dx:Math.abs(x)<threshold?0:Math.sign(x),dy:Math.abs(y)<threshold?0:Math.sign(y)}
}

export function createStream(weights,side,pilot){
  if(!weights.riptide?.stream)return pilot
  const p={...defaults,...weights.riptide.stream}
  const route=steering(weights.build),clock=calibrator(),edge=side*z/2
  let first,last,action,body,mark,seen=-Infinity,good=0,excluded=false
  let firstGap,irregular=false,gaps=0
  return f=>{
    if(!f?.alive)return pilot(f)
    if(last?.tick===f.tick)return action
    if(excluded)return pilot(f)
    const base=pilot(f),{tick,gridX:x,gridY:y}=f
    const t=tick-(first??=tick),dt=last?tick-last.tick:0
    const ux=dt?(x-last.x)/dt:0,uy=dt?(y-last.y)/dt:0
    last={x,y,tick}
    if(dt){
      firstGap??=dt
      if(firstGap!==dt)irregular=true
      if(dt>1)gaps++
    }
    const shots=[],mine=[]
    let target
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)){
        const a=o.x+ux,b=o.y+uy
        if(a*a+b*b<71**2)mine.push({x:a,y:b,radius:o.radius})
      }
      if(o.color!==15)continue
      // A fading radius-10 round passes through 11, 12, 13, 15 and 16.
      // A radius-14 center, a large round or a drone contradicts the class.
      if(o.sides!==1||o.radius===14||o.radius>=18&&o.radius!==34){
        excluded=true
        return action=base
      }
      if(o.radius===34)target=o
      if(o.radius===10)shots.push(o)
    }
    if(target){
      const a=x+target.x,b=y+target.y,h=body?t-body.t:100
      let vx=0,vy=0
      if(h<=10){
        const mix=1-.48**h
        vx=body.vx+mix*((a-body.x)/h-body.vx)
        vy=body.vy+mix*((b-body.y)/h-body.vy)
      }
      body={x:a,y:b,t,vx,vy}
    }
    if(shots.length>=p.min){
      if(++good>=3)seen=t
    }else good=Math.max(0,good-1)
    const done=a=>action=route.remember(t,a)
    const c=clock.observe(t,mine)
    if(!irregular||gaps<3||t<36||c.points<4||t-seen>=p.tail)return done(base)
    const q=source(x,y,shots,p)
    if(q){
      const w=mark&&t-mark.t<35?.32:1
      mark={x:w*q.x+(1-w)*(mark?.x??0),y:w*q.y+(1-w)*(mark?.y??0),t}
    }
    const age=body?t-body.t:Infinity,known=age<=p.guard
    const seek=mark&&t-mark.t<p.tail
    if(!known&&!seek)return done(base)
    const blend=known?(seek?clip(age/p.guard)*p.bias:0):1
    const vx=known?body.vx:0,vy=known?body.vy:0,h=Math.min(age,18)
    const tx=clip((1-blend)*((body?.x??0)+vx*h)+blend*(mark?.x??0),edge)
    const ty=clip((1-blend)*((body?.y??0)+vy*h)+blend*(mark?.y??0),edge)
    const d=Math.max(1,Math.hypot(tx-x,ty-y)),nx=(tx-x)/d,ny=(ty-y)/d
    let out=base
    if(p.move||p.seek&&!target){
      const drive=target?p.drive*clip((d-p.gap)/105):2
      const slide=(Math.floor(t/p.turn)%2?1:-1)*(target?p.orbit:p.travel??.45)
      const move=command(nx*drive-ny*slide-.35*(x/edge)**3,ny*drive+nx*slide-.35*(y/edge)**3)
      out={...base,...move}
    }
    const targetState={x:tx,y:ty,d,vx,vy},s={t,c,x,y,ux,uy,dt}
    if(p.danger)out=route.choose(f,s,targetState,p,out)
    return done(aim(s,targetState,p,out,edge))
  }
}
