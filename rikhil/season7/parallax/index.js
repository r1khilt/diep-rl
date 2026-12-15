// A discrete learned camera model rolls out two successive 16-tick fans.
// The real pilot always supplies movement and the firing schedule.
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z} from '../builds.js'
import {rng} from '../../sim/engine.js'
import {planner} from './network.js'
export const warm=96,step=16,width=32,scale=63
export const actions=['Ribbon','left','right','split','reverse']
export const quantize=v=>Math.round(Math.max(-2,Math.min(2,v))*scale)
export function camera(side){
  const watch=observe(side*z/2),confirm=recognize()
  let last,ax=0,ay=0
  return (f,t)=>{
    // Use geometry only. Neither the pilot command nor HUD enters the model.
    const s=watch({entities:f.entities,gridX:f.gridX,gridY:f.gridY,healthFraction:1},t,{dx:0,dy:0})
    const seen=confirm(f,t)
    if(!s||s.lag||!seen){last=null;return}
    const {vx,vy,nx,ny}=s
    if(!last)ax=ay=0
    else{ax=.66*ax+.34*(vx-last.vx);ay=.66*ay+.34*(vy-last.vy)}
    last={vx,vy}
    const encode=()=>{
      const q=s.features(0,0)
      return Int8Array.from([1,q[0],...q.slice(7,11),q[15],q[16],
        nx*ax+ny*ay,nx*ay-ny*ax,Math.cos(4*Math.atan2(ny,nx)),Math.sin(4*Math.atan2(ny,nx)),
        ...q.slice(28,48)],quantize)
    }
    return {s,encode}
  }
}

export function place(a,s,code){
  if(!code||!s||!a.fire)return a
  const sign=code===1||code===3?-1:1
  const pixels=code<=2?28:s.group===0?0:(s.group%2?-38:38)
  if(!pixels)return a
  const angle=sign*Math.min(.17,Math.max(-.17,pixels/s.d))
  const x=a.aimX,y=a.aimY*540/960,c=Math.cos(angle),b=Math.sin(angle)
  const clip=v=>Math.max(-1,Math.min(1,v))
  return {...a,aimX:clip(x*c-y*b),aimY:clip((x*b+y*c)*960/540)}
}

export function createParallax({build,parallax:p},side,pilot){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Ribbon build')
  const read=camera(side)
  const explore=p.explore===undefined?null:rng(p.explore)
  const plan=p.network&&planner(p.network,p.depth,p.cost)
  if(!explore&&!plan&&!Number.isInteger(p.constant))throw Error('Missing policy')
  let last,action,initial,code=0,sample,changed=0,frames=0,decisions=0,at=-Infinity
  const counts=Array(actions.length).fill(0)
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return action
    last=f.tick
    const t=f.tick-(initial??=f.tick),base=pilot(f),state=read(f,t)
    frames++
    if(t>=warm&&t%step===0){
      at=t
      code=0
      const x=state?.encode()??new Int8Array(width)
      if(state){
        code=explore?Math.floor(explore()*actions.length):plan?plan(x):p.constant
        if(!actions[code])throw Error('Invalid trajectory')
        counts[code]++
        decisions++
      }
      if(explore)sample={x,code}
    }
    action=t-at<step?place(base,state?.s,code):base
    if(p.collect&&action!==base)changed++
    return action
  }
  if(explore)act.pull=()=>{const row=sample;sample=undefined;return row}
  if(p.collect)act.sample=()=>({counts,decisions,changed,frames})
  return act
}
