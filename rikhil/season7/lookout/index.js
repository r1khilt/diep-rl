// Estimate the source of a dense stream from visible projectiles. The trigger
// deliberately requires a stable half-rate camera. No enemy label is read.
import {z} from '../builds.js'
import {timing} from '../swell/clock.js'
const clip=(x,k=1)=>Math.max(-k,Math.min(k,x))
const normalize=(dx,dy)=>{
  const h=Math.hypot(dx,dy)||1
  return [Math.abs(dx)/h<.3827?0:Math.sign(dx),Math.abs(dy)/h<.3827?0:Math.sign(dy)]
}
export const defaults={warm:16,min:6,wait:36,gap:175,drive:2.6,orbit:.75,turn:43,
  strafe:1.15,push:1.5,bias:.55,tail:72,guard:40,lead:.7,extra:0,self:1,offset:0,
  stack:1,spread:.025,range:745,angle:.15,seek:1,aim:1,move:1,lock:0}

export function source(x,y,shots,p){
  // The first observed rounds after a fresh volley are usually closest to
  // the shooter. Average directions near the edge while rejecting strays.
  let weight=0,sx=0,sy=0
  const limit=shots.reduce((d,q)=>Math.max(d,Math.hypot(q.x,q.y)),0)
  for(const q of shots){
    const r=Math.max(1,Math.hypot(q.x,q.y))
    if(r<135||r<limit-160)continue
    const w=(r/limit)**2
    sx+=w*q.x/r;sy+=w*q.y/r;weight+=w
  }
  const h=Math.hypot(sx,sy)
  if(!weight||h<weight*.68)return
  const d=Math.max(limit+85,p.range)
  return {x:x+d*sx/h,y:y+d*sy/h}
}

export function createLookout({build,lookout},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Lookout requires Spread Shot with full reload')
  const p={...defaults,...lookout},edge=side*z/2,clock=timing()
  let previous,first,action,body,mark,lastCenter=-Infinity,good=0,active=-Infinity,half=true
  return frame=>{
    if(!frame?.alive)return pilot(frame)
    const {tick,gridX:x,gridY:y}=frame
    if(previous?.tick===tick)return action
    const t=tick-(first??=tick),base=pilot(frame)
    const dt=previous?tick-previous.tick:0
    const ux=dt?(x-previous.x)/dt:0,uy=dt?(y-previous.y)/dt:0
    previous={tick,x,y}
    if(dt&&dt!==2)half=false
    if(!half)return action=base
    const when=clock.observe(frame,t)
    const finish=a=>action=clock.remember(t,a)
    let target
    const shots=[]
    for(const o of frame.entities){
      if(o.self||o.color!==15||o.sides!==1)continue
      if(o.radius===34)target=o
      if(o.radius===14)lastCenter=t
      if(o.radius===10)shots.push(o)
    }
    if(target){
      const a=x+target.x,b=y+target.y,h=body?t-body.t:100
      let vx=0,vy=0
      if(h<=8){
        vx=.4*body.vx+.6*(a-body.x)/h
        vy=.4*body.vy+.6*(b-body.y)/h
      }
      body={x:a,y:b,t,vx,vy}
    }
    if(shots.length>=p.min&&t-lastCenter>p.wait){
      if(++good>=3)active=t
    }else good=Math.max(0,good-1)
    if(t-lastCenter<=p.wait)active=-Infinity
    if(t<p.warm||t-active>=p.tail||!when||when.kind!=='stable')return finish(base)
    const q=source(x,y,shots,p)
    if(q){
      const w=mark&&t-mark.t<36?.32:1
      mark={x:w*q.x+(1-w)*(mark?.x??0),y:w*q.y+(1-w)*(mark?.y??0),t}
    }
    const age=body?t-body.t:Infinity,known=age<=p.guard
    const canSeek=mark&&t-mark.t<p.tail
    if((!known&&!canSeek)||(!target&&!p.seek))return finish(base)
    // Extrapolate a recent sighting only briefly. Blend with the observed
    // stream after the rival has crossed the viewport boundary.
    const blend=known?(canSeek?clip(age/Math.max(2,p.guard))*p.bias:0):1
    const lead=Math.min(20,age)
    const tx=(1-blend)*((body?.x??0)+lead*(body?.vx??0))+blend*(mark?.x??0)
    const ty=(1-blend)*((body?.y??0)+lead*(body?.vy??0))+blend*(mark?.y??0)
    const a=clip(tx,edge)-x,b=clip(ty,edge)-y,d=Math.max(1,Math.hypot(a,b))
    const nx=a/d,ny=b/d,spin=Math.floor(t/p.turn)%2?1:-1
    const out={...base}
    if(p.move){
      const drive=target?p.drive*clip((d-p.gap)/105):p.push
      const turn=spin*(target?p.orbit:p.strafe)
      const mx=drive*nx-turn*ny-.35*(x/edge)**3
      const my=drive*ny+turn*nx-.35*(y/edge)**3
      ;[out.dx,out.dy]=normalize(mx+p.lock*base.dx,my+p.lock*base.dy)
    }
    if(p.aim&&when.active){
      const delay=when.delay+p.offset
      const h=delay+p.extra+p.lead*Math.max(0,(d-158)/(41*z))
      const sx=a+(known?body.vx:0)*h-ux*p.self*(delay-1)
      const sy=b+(known?body.vy:0)*h-uy*p.self*(delay-1)
      const wing=Math.floor(t/8)%2?1:-1
      const angle=Math.atan2(sy,sx)+wing*when.group*Math.PI/12*p.stack+(target?0:p.spread*wing)
      out.aimX=.55*Math.cos(angle);out.aimY=.55*960/540*Math.sin(angle);out.fire=true
    }
    return finish(out)
  }
}
