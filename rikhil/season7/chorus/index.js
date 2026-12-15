// One irrevocable decision from the first 65 camera frames. Every branch
// delegates to the same frozen pilot until its own warm-up has completed.
import {observe} from '../vtrace/index.js'
import {z} from '../builds.js'
import {shadow} from '../duelist/shadow.js'
import {createDuelist} from '../duelist/index.js'
import {createRipple} from '../ripple/index.js'
import {compile} from '../memory/network.js'

export const warm=64,stride=8,width=40
export const names=['Summit','Duelist','Shadow','Helm','Surge']
const clamp=x=>Math.max(-2,Math.min(x,2))

export function opening(side){
  const edge=side*z/2,watch=observe(edge),check=shadow(edge)
  let first,previous,count=0,speed=0,turns=0,reversals=0,sideways=0,initial
  return ({gridX,gridY,tick,entities})=>{
    const t=tick-(first??=tick)
    if(t>warm)return
    // The shared optical trackers also serve policies which can read the HUD.
    // Supply no HUD information or previous pilot commands to this encoder.
    const f={tick:t,gridX,gridY,entities,healthFraction:1}
    const s=watch(f,t,{dx:0,dy:0}),a=check(f,t,s)
    if(s){
      const slide=s.nx*s.vy-s.ny*s.vx
      count++
      initial??=s.d
      speed+=Math.hypot(s.vx,s.vy)
      sideways+=Math.abs(slide)
      if(previous?.t===t-1){
        turns+=Math.abs(previous.slide-slide)
        if(previous.slide*slide<0)reversals++
      }
      previous={slide,t}
    }
    if(t%stride)return
    const q=s?.features(0,0)??new Float32Array(48)
    const x=[+!!s,t/warm,count/(t+1),gridX/edge,gridY/edge,
      a?Math.min(1,a.n/18):0,(a?.error??0)*12,a?.n?a.outliers*7/a.n:0,
      speed/(count||1)/6,sideways/(count||1)/5,turns/(count||1),reversals/(count||1)*8,
      s?(initial-s.d)/220:0,q[0],...q.slice(7,17),...q.slice(28,36),
      q[36]+q[39],q[37]+q[40],q[38]+q[41],q[42]+q[45],q[43]+q[46],q[44]+q[47],
      s?Math.abs(previous.slide)/5:0,s?Math.abs(q[9]):0]
    return Float32Array.from(x,clamp)
  }
}

export function choice(logits){
  let best=0
  for(let i=1;i<names.length;i++)if(logits[i]>logits[best])best=i
  return best
}

export function createChorus({build,chorus},side,pilot){
  const {network,duelist,ripple,collect}=chorus
  if(network.attention||network.depth||network.stride!==stride||
      (duelist.warm??80)<=warm||(ripple.warm??70)<=warm)throw Error('Invalid Chorus recipe')
  const infer=compile(network),encode=opening(side)
  let base,last,held,first,selected,changed=0,frames=0,steps=0
  const cached=()=>base
  let options=[cached,createDuelist({build,duelist},side,cached),
    createDuelist({build,duelist:{...duelist,shadow:true}},side,cached),
    createRipple({build,ripple},side,cached),createDuelist({build,duelist:{constant:5}},side,cached)]
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return held
    last=f.tick
    base=pilot(f)
    frames++
    if(options){
      const t=f.tick-(first??=f.tick)
      // A dropped frame invalidates the fixed-length observed prefix.
      if(t!==frames-1)selected=0
      else{
        const x=encode(f)
        if(x){
          const {logits}=infer(x)
          steps++
          if(t===warm)selected=choice(logits)
        }
      }
      if(selected===undefined){
        for(let i=1;i<options.length;i++)options[i](f)
        return held=base
      }
      const chosen=options[selected]
      options=null
      specialist=chosen
    }
    const a=specialist(f)
    if(collect&&(a.dx!==base.dx||a.dy!==base.dy||a.aimX!==base.aimX||a.aimY!==base.aimY||a.fire!==base.fire))changed++
    return held=a
  }
  let specialist
  if(collect)act.sample=()=>({selected,changed,frames,steps})
  return act
}
