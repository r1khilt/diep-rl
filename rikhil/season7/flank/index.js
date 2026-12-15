import {response} from './factory.js'
// Auto Gunner and Streamliner are rapid-fire cameras. The Wild pilot
// supplies a motion baseline. Only measured camera positions enter aim.
import {band} from './band.js'
import {types,z} from '../builds.js'
import {silhouette} from '../guidance.js'
import {createWild} from '../wild/index.js'
const clamp=(n,k=1)=>Math.min(k,Math.max(-k,n))
export const defaults={lead:.8,extra:0,own:1,smooth:.6,sweep:0,pulse:4,drift:0,focus:0,anticipate:0,
  gap:450,orbit:1.5,drive:1.9,chase:.5,turn:25,avoid:6,margin:24,horizon:21,wall:1.5,center:.2}
export function createFlank({build,flank},side){
  const {tank,stats}=build
  if(![39,43].includes(tank)||stats[1]!==7)throw Error('Flank needs Auto Gunner or Streamliner with full reload')
  if(flank.box)return response(build,side,flank,createFlank)
  const def=types[tank],scale=1/def.fieldFactor,edge=z*side/2
  const p={...defaults,...flank},pilot=createWild({build,wild:p},side)
  const move=p.band&&band(p.band,edge)
  const speed=(20+3*stats[4])*z*1.1
  let first,prev,last,action,slow=false
  return f=>{
    if(!f?.alive)return {}
    const {tick}=f
    if(prev?.tick===tick)return action
    const ordinary=pilot(f),t=tick-(first??=tick),dt=prev?tick-prev.tick:1
    const x=f.gridX*scale,y=f.gridY*scale,ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    if(dt>1)slow=true
    prev={x,y,tick}
    let body
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      const k=silhouette(o,scale)
      if(k==='body'||k==='box'){body=o;break}
    }
    if(body){
      const a=x+body.x*scale,b=y+body.y*scale,h=last?t-last.t:100
      let vx=0,vy=0,ax=0,ay=0
      if(h<7){
        const k=1-(1-p.smooth)**h
        vx=last.vx+k*((a-last.a)/h-last.vx)
        vy=last.vy+k*((b-last.b)/h-last.vy)
        ax=last.ax*.67+.33*(vx-last.vx)/h
        ay=last.ay*.67+.33*(vy-last.vy)/h
      }
      last={a,b,t,vx,vy,ax,ay}
    }
    const base=move?move(ordinary,{t,x,y,ux,uy,last}):ordinary
    if(!last||t-last.t>16||p.baseline)return action=base
    const {a,b,vx,vy,ax,ay}=last
    const delay=slow?4:2
    const dx=a-x,dy=b-y,r=Math.max(1,Math.hypot(dx,dy))
    const phase=Math.floor((t+delay-2)%8/2)
    const flight=Math.max(0,(r-54-115*(1-Math.exp(-r/275)))/speed)
    const h=t-last.t+delay+p.lead*flight+p.extra
    const curve=p.anticipate*Math.min(110,.5*h*h)
    const tx=clamp(a+vx*h+ax*curve,edge)-x-ux*(delay-1)*p.own
    const ty=clamp(b+vy*h+ay*curve,edge)-y-uy*(delay-1)*p.own
    // Four alternating barrel offsets create a comb. A partial correction
    // can focus adjacent lanes or spread them over a wider target.
    const lateral=tank===39?[17,-17,32,-32][phase]*z*1.01**44*p.focus:0
    const wave=p.sweep*(Math.floor(t/p.pulse)%2?1:-1)
    const lead=p.drift*clamp((vy*dx-vx*dy)/(4*r))
    const angle=Math.atan2(ty,tx)+Math.atan2(wave+lateral+lead,r)
    return action={...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
}
