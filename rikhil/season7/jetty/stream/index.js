// Camera-only pursuit. A stream of small rounds can remain visible even
// when its source is beyond the vertical edge of the camera.
import {source} from '../../lookout/index.js'
import {z} from '../../builds.js'
import {calibrator,groupAt} from '../../phase/lock.js'
const clip=(v,b=1)=>Math.max(-b,Math.min(b,v))
const direction=(v,h)=>Math.abs(v/h)<.3827?0:Math.sign(v)
export function createStream(weights,side,pilot){
  if(!weights.jetty?.stream)return pilot
  const p={min:4,range:745,tail:65,gap:100,turn:38,orbit:.2,travel:.35,move:true,
    aim:true,lead:.42,extra:0,stack:1,...weights.jetty.stream}
  const edge=side*z/2,clock=calibrator()
  let first,last,body,mark,action,evidence=0,active=-Infinity,excluded=false
  return f=>{
    if(!f?.alive||excluded)return pilot(f)
    const {tick,gridX:x,gridY:y}=f
    if(last?.tick===tick)return action
    const base=pilot(f),t=tick-(first??=tick),dt=last?tick-last.tick:1
    const ux=last?(x-last.x)/dt:0,uy=last?(y-last.y)/dt:0
    last={tick,x,y}
    const shots=[],mine=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)mine.push(o)
      if(o.color!==15)continue
      if(o.sides!==1||o.radius!==10&&o.radius!==34){excluded=true;return base}
      if(o.radius===10)shots.push(o)
      else{
        const a=x+o.x,b=y+o.y,h=body?t-body.t:100
        const vx=h<8?.35*body.vx+.65*(a-body.x)/h:0
        const vy=h<8?.35*body.vy+.65*(b-body.y)/h:0
        body={x:a,y:b,t,vx,vy}
      }
    }
    const state=clock.observe(t,mine)
    const finish=a=>action=clock.remember(t,a)
    const q=shots.length>=p.min&&source(x,y,shots,p)
    if(q){
      if(++evidence>=2)active=t
      mark={...q,t}
    }
    if(t-active>p.tail)return finish(base)
    const age=body?t-body.t:Infinity,seen=age<=21
    const tx=seen?body.x+age*body.vx:mark.x
    const ty=seen?body.y+age*body.vy:mark.y
    const rx=clip(tx,edge)-x,ry=clip(ty,edge)-y,r=Math.hypot(rx,ry)||1
    const out={...base}
    if(p.move){
      const push=(p.drive??1)*clip((r-p.gap)/96),slide=(seen?p.orbit:p.travel)*(Math.floor(t/p.turn)%2?1:-1)
      const mx=push*rx-slide*ry,my=push*ry+slide*rx,h=Math.hypot(mx,my)||1
      out.dx=direction(mx,h);out.dy=direction(my,h)
    }
    // Hold a horizontal offset to reduce the value of a taller viewport.
    // Stick to one side until crossing the last known source.
    if(p.offset){
      out.dx=Math.sign(rx)*Math.sign(Math.abs(rx)-p.offset)
      out.dy=Math.abs(ry)<p.vertical?0:Math.sign(ry)
      if(p.weave&&Math.abs(ry)>500)out.dx=Math.floor(t/p.weave)%2?1:-1
    }
    if(p.aim){
      const delay=state.jitter?5:state.delay
      const group=groupAt(state,t,{center:1,delay})
      const lead=delay+p.extra+p.lead*Math.max(0,(r-158)/(41*z))
      const ax=rx+(seen?body.vx*lead:0)-ux*(delay-1)
      const ay=ry+(seen?body.vy*lead:0)-uy*(delay-1)
      const turn=Math.floor(t/8)%2?1:-1
      const angle=Math.atan2(ay,ax)+turn*group*Math.PI/12*p.stack
      out.aimX=.55*Math.cos(angle);out.aimY=.55*960/540*Math.sin(angle);out.fire=true
    }
    // Use recoil to gain ground while the source stays beyond the viewport.
    if(p.boost&&(!seen||r>p.boost)){
      out.aimX=-.55*rx/r;out.aimY=-.55*960/540*ry/r;out.fire=true
    }
    return finish(out)
  }
}
