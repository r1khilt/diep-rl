// Commit to one tactic from an opening movement signature. The pilot stays
// live so an unconfirmed target or delayed camera always returns to Kestrel.
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {screen} from '../phase/screen.js'
import {z} from '../builds.js'
import {shadow,allow} from './shadow.js'

const cover={gap:300,drive:2.2,orbit:.9,turn:44,follow:.1,cut:.4,hold:.2757182016938758,
  wall:.45,danger:8,margin:22,block:.12,horizon:18}
export const arms=[
  {name:'Kestrel'},
  {name:'Shield',move:cover},
  {name:'Scissor',move:cover,width:64,split:1},
  {name:'Sweep',width:54,split:2},
  {name:'Pinwheel',move:{...cover,gap:255,orbit:1.65,turn:21,hold:.2,drive:2.8,margin:18,follow:.18},width:50,split:3},
  {name:'Surge',move:{...cover,gap:240,turn:36,drive:3.1,hold:.18,margin:21,block:.04},surge:true},
  {name:'Rail',move:{...cover,gap:330,turn:61,follow:.28,cut:1.25,margin:24,wall:.08},width:46,split:1}
]
export const width=14
const clip=(x,b=1)=>Math.max(-b,Math.min(b,x))

function signature(edge){
  let first,last,n=0,tangent=0,radial=0,motion=0,turn=0,reversals=0,pressure=0,center=0,wing=0
  return (s,f)=>{
    const {nx,ny,vx,vy,rx,ry,t}=s,slide=nx*vy-ny*vx,drift=nx*vx+ny*vy
    if(!first)first=s.d
    n++
    tangent+=Math.abs(slide);radial+=drift;motion+=Math.hypot(vx,vy)
    if(last&&t-last.t<4){
      turn+=Math.abs(slide-last.slide)
      if(Math.sign(slide)!==Math.sign(last.slide))reversals++
    }
    last={slide,t}
    for(const o of f.entities){
      if(o.self||o.sides!==1||o.radius!==10&&o.radius!==14)continue
      const a=nx*o.x+ny*o.y,b=Math.abs(nx*o.y-ny*o.x)
      if(a<0||a>s.d)continue
      if(o.color===15){
        if(b<54)center++
        else if(b<160)wing++
      }else if(o.color===2&&(o.x-rx)**2+(o.y-ry)**2<90**2)pressure++
    }
    return ()=>{
      const wall=(x,y)=>(edge-Math.max(Math.abs(x),Math.abs(y)))/400
      return [motion/n/6,tangent/n/5,radial/n/4,turn/n,reversals/n*8,center/n/4,wing/n/4,
        pressure/n,wall(s.x+rx,s.y+ry),wall(s.x,s.y),(s.d-450)/300,(first-s.d)/220,
        (1-f.healthFraction)*4,Math.abs(slide)/5].map(v=>clip(v,2))
    }
  }
}

export function values(model,x){
  const sum=Array(arms.length).fill(0)
  for(let node of model.trees){
    while(node.at!==undefined)node=x[node.at]<node.cut?node.left:node.right
    for(let k=1;k<sum.length;k++)sum[k]+=node.values[k]/model.trees.length
  }
  return sum
}
export function choose(model,x){
  const scores=values(model,x)
  let best=0,top=model.threshold
  for(const code of model.codes)if(scores[code]>top){top=scores[code];best=code}
  return best
}

// Spread the staggered wings over the predicted flanks. Alternate lanes
// either within one fan or with the rival's observed lateral momentum.
function aim(p,s,action){
  const {group,t,d,nx,ny,vx,vy}=s
  if(!p.split||!group)return action
  const spin=Math.floor(t/8)%2?1:-1,side=nx*vy-ny*vx
  const flank=p.split===1?(group%2?1:-1):p.split===2?
    (Math.abs(side)>.85?Math.sign(side):spin):Math.floor(t/16)%2?1:-1
  const target=flank*p.width*group/5
  const angle=Math.atan2(540*action.aimY,960*action.aimX)-spin*group*Math.PI/12*.08+
    clip(target/d,.21)
  return {...action,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}

export function createDuelist({build,duelist},side,pilot){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Kestrel build')
  const {warm=80,minimum=24,constant,model,collect}=duelist
  const edge=side*z/2,watch=observe(edge),confirm=recognize(),record=signature(edge)
  const verify=duelist.shadow&&shadow(edge)
  let first,last,action,code,move,report,count=0,damaged=-Infinity,health=1,boost=-Infinity
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return action
    last=f.tick
    const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
    const evidence=verify&&code===undefined?verify(f,t,s):null
    if(!seen||!s||s.lag)return action=base
    if(f.healthFraction<health)damaged=t
    health=f.healthFraction
    if(code===undefined){
      const signature=record(s,f)
      if(++count<minimum||t<warm)return action=base
      const x=signature()
      const proposed=constant??(model?choose(model,x):0)
      code=verify&&!allow(evidence,health)?0:proposed
      if(!arms[code])throw Error('Bad Duelist option')
      if(collect)report={code,x,t,...(verify?{proposed,evidence}:{})}
      if(arms[code].move)move=screen(arms[code].move,edge,build)
    }
    if(!code)return action=base
    const p=arms[code]
    const a=move?move(base,{...s,f,body:{x:s.rx,y:s.ry}}):base
    if(p.surge){
      // Continue a well-covered approach briefly, even as the pilot turns.
      if(t-boost>70&&t-damaged>45&&health>.52&&s.d<465&&s.d>225){
        const q=s.features(0,0)
        if(q[33]>.32&&q[34]>.3&&q[32]<.35)boost=t
      }
      if(t-boost<13&&t>damaged+3){
        const angle=Math.round(Math.atan2(s.ny+.15*s.vy,s.nx+.15*s.vx)*4/Math.PI)*Math.PI/4
        return action={...a,dx:Math.round(Math.cos(angle)),dy:Math.round(Math.sin(angle))}
      }
    }
    return action=aim(p,s,a)
  }
  if(collect)act.pull=()=>{const d=report;report=undefined;return d}
  return act
}
