// Off-policy option controller for Spread Shot mirrors. The frozen Striker
// always runs, including while the learned controller takes temporary control.
import {createStriker,fanClock} from '../striker/index.js'
import {layout,workspace,forward,choose} from '../../season4/net.js'
import {silhouette} from '../guidance.js'
import {z} from '../builds.js'

export const movements=['base','squeeze','left','right','shadow','retreat','charge']
export const aims=['base','stack','fan','cross','cut','screen']
// Fine-tuning around Cross uses the same 7 x 6 layout for two independent
// aiming parameters. Index zero on each axis reproduces Cross exactly.
export const stacks=[1.08,1.04,1,1.12,1.16,.96,1.20]
export const leads=[.35,.1,.55,.75,.95,-.1]
export const inputs=48
export const policyLayout=hidden=>layout(inputs,hidden,movements.length+aims.length,[movements.length,aims.length])
const clamp=(v,r=1)=>Math.max(-r,Math.min(v,r))
const rot=(x,y)=>Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
export function observe(edge){
  let prev,target,vx=0,vy=0,damage=0,hit=0,fan=-Infinity,other=-Infinity
  const clock=fanClock()
  return (f,t,base)=>{
    const x=f.gridX,y=f.gridY
    const dt=prev?t-prev.t:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    hit=f.healthFraction<prev?.health?1:hit*.96**dt
    damage=damage*.987**dt+Math.max(0,(prev?.health??1)-f.healthFraction)
    prev={x,y,t,health:f.healthFraction}
    let body,wings=0,center=false,pellets=0
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15)continue
      const shape=silhouette(o,1)
      if(shape==='body')body=o
      else if(shape==='large'||shape==='box'||o.sides===3)other=t
      else if(o.sides===1&&(o.radius===10||o.radius===14))pellets++
    }
    const {group,lag}=clock(t,dt,center,wings)
    if(pellets>=2)fan=t
    if(body){
      const a=x+body.x,b=y+body.y,h=target?t-target.t:1000
      if(h<=6){
        const w=1-.48**h
        vx+=w*((a-target.x)/h-vx)
        vy+=w*((b-target.y)/h-vy)
      }else vx=vy=0
      target={t,x:a,y:b}
    }
    if(t-fan>60||t-other<100||!target||t-target.t>10)return
    const rx=target.x-x,ry=target.y-y,d=Math.max(1,Math.hypot(rx,ry))
    const nx=rx/d,ny=ry/d,fx=target.x,fy=target.y
    const dot=(a,b)=>nx*a+ny*b,cross=(a,b)=>nx*b-ny*a
    // Estimate strength in three visible lanes of each fan. A center
    // projectile and a secondary projectile have different impact weights.
    const features=(move,aim)=>{
      const lanes=new Float32Array(12)
      let near=750,mine=750,left=0,right=0,arriving=0,sent=0,cover=0,barrier=0
      for(const q of f.entities){
        if(q.self||q.sides!==1||q.radius!==10&&q.radius!==14||q.color!==15&&q.color!==2)continue
        const ahead=dot(q.x,q.y),side=cross(q.x,q.y),ally=q.color===2
        const h=ally?d-ahead:ahead,w=q.radius===14?1:.6
        if(h< -40||h>d+65||Math.abs(side)>195)continue
        const r=Math.hypot(h,side)
        const lane=side< -52?0:side>52?2:1
        const band=h<190?0:3
        lanes[(ally?6:0)+lane+band]+=w*.4
        if(ally){
          mine=Math.min(mine,r)
          if(h<180)sent+=w
          if(ahead<150&&lane===1)cover+=w
        }else{
          near=Math.min(near,r)
          if(h<180)arriving+=w
          if(d-h<150&&lane===1)barrier+=w
          if(h<320){if(side<0)left+=w;else right+=w}
        }
      }
      return [
        (d-400)/300,f.healthFraction*2-1,hit,damage*3,Math.exp(-t/80),t/900,lag?1:0,
        dot(ux,uy)/7,cross(ux,uy)/7,dot(vx,vy)/7,cross(vx,vy)/7,
        dot(x,y)/edge,cross(x,y)/edge,dot(fx,fy)/edge,cross(fx,fy)/edge,
        (edge-Math.max(Math.abs(fx),Math.abs(fy)))/300,(edge-Math.max(Math.abs(x),Math.abs(y)))/300,
        Math.abs(nx),Math.abs(ny),Math.abs(ry)/540,Math.abs(rx)/960,
        dot(base.dx,base.dy),cross(base.dx,base.dy),move/6,aim/5,
        Math.sin(t*Math.PI/8),Math.cos(t*Math.PI/8),group/5,
        near/350,mine/350,left/3,right/3,arriving/3,sent/3,cover/3,barrier/3,...lanes
      ].map(v=>clamp(v,2))
    }
    return {x,y,nx,ny,ux,uy,vx,vy,rx,ry,d,t,group,lag,features}
  }
}
export function steer(s,move,aim,base,edge,speed,refine){
  const {x,y,nx,ny,ux,uy,vx,vy,rx,ry,d,t,group,lag}=s
  const result={...base}
  if(!refine&&move){
    // Pressure, orbit and retreat all retain part of Striker's suggested
    // dodge. A committed charge is also available for short finishing plays.
    const radial=move===5?-1.3:move===6?2:clamp((d-(move===1?145:move===4?290:255))/135)
    const tangential=move===2?1.3:move===3?-1.3:0
    const chase=move===4?.21:.06
    const blend=move===6?.08:move===1?.52:.68
    const wall=a=>clamp(Math.sign(a)*Math.max(0,Math.abs(a)+135-edge)/135)
    const a=radial*nx-tangential*ny+chase*vx+blend*base.dx-wall(x)
    const b=radial*ny+tangential*nx+chase*vy+blend*base.dy-wall(y)
    const angle=rot(a,b)
    result.dx=Math.round(Math.cos(angle))
    result.dy=Math.round(Math.sin(angle))
  }
  if(refine||aim){
    // Time each staggered wing separately. The projectile's initial velocity
    // decays toward its cruise speed and the rival may be near a boundary.
    const wing=Math.floor(t/8)%2?1:-1
    const muzzle=65-group*4
    const lagTicks=lag?3:1
    const speedScale=refine?leads[aim]:aim===1?.93:aim===2?.65:aim===3?.35:aim===4?1.35:.05
    let ax=rx,ay=ry
    for(let i=0;i<2;i++){
      const r=Math.hypot(ax,ay)
      const lead=lagTicks+1+speedScale*Math.max(0,(r-muzzle-115*(1-Math.exp(-r/275)))/speed)
      ax=clamp(x+rx+vx*lead,edge)-x-ux*lagTicks
      ay=clamp(y+ry+vy*lead,edge)-y-uy*lagTicks
    }
    const stack=refine?stacks[move]:aim===2?.89:aim===3?1.08:1
    const angle=Math.atan2(ay,ax)+wing*group*Math.PI/12*stack
    result.aimX=Math.cos(angle)*.55
    result.aimY=Math.sin(angle)*.55*960/540
  }
  return result
}
export function createVTrace({build,vtrace},side){
  const {core,hidden=32,stride=32,weights,explore,collect,constant}=vtrace
  const frozen=createStriker({build,striker:core},side)
  const edge=side*z/2,track=observe(edge),speed=z*(20+3*build.stats[4])
  const L=policyLayout(hidden),work=workspace(L)
  const theta=weights instanceof Float32Array?weights:weights&&Float32Array.from(weights)
  if(theta&&theta.length!==L.size)throw Error('Invalid V-trace policy')
  let seed=explore
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  let start,previous,action,next=0,move=0,aim=0,report
  const act=f=>{
    if(!f?.alive)return {}
    if(previous===f.tick)return action
    previous=f.tick;start??=f.tick
    const t=f.tick-start
    const base=frozen(f),s=track(f,t,base)
    if(!s)return action=base
    if(t>=next){
      const obs=s.features(move,aim)
      let pick={code:constant??0,logp:0}
      if(theta){
        forward(L,theta,obs,0,work)
        pick=choose(L,work,explore===undefined?undefined:random)
      }
      move=pick.code%movements.length
      aim=Math.floor(pick.code/movements.length)
      next=t+stride
      if(collect)report={...pick,obs}
    }
    return action=steer(s,move,aim,base,edge,speed,vtrace.refine)
  }
  if(collect)act.pull=()=>{const sample=report;report=undefined;return sample}
  return act
}
