import {rng} from '../../sim/engine.js'
import {camera} from '../parallax/index.js'
import {field} from '../breakwater/field.js'
import {rhythm} from '../breakwater/fan.js'
import {dirs,paths} from '../breakwater/plan.js'
import {defaults} from '../breakwater/index.js'
import {z,accel} from '../builds.js'

export const names=['Keep','Press','Sweep']
export const width=7,size=width*2
export const initial=()=>Array.from({length:size},(_,i)=>i%width?0:-.11)
const speed=10*accel(0)
const clip=v=>Math.min(1,Math.max(-1,v))
const index=a=>a.dx+1+3*(a.dy+1)

// The frozen command remains admissible. Propose radial pressure and
// a committed lateral turn, vetoing moves through the projected lanes.
export function menu(s,a,near,edge){
  const {nx,ny,x,y,d,ux,uy,vx,vy}=s
  const base=index(a),b=dirs[base]
  const radial=(x,y)=>nx*x+ny*y,lateral=(x,y)=>nx*y-ny*x
  const slide=lateral(ux,uy),theirs=lateral(vx,vy)
  const spin=Math.sign(slide+.5*theirs+1.4*lateral(b.x,b.y))||1
  const wall=(x,y)=>clip((Math.max(Math.abs(x),Math.abs(y))+160-edge)/120)
  const drive=clip((d-275)/90)
  const choose=(r,l)=>{
    let best=base,score=-Infinity
    for(let i=0;i<9;i++){
      const q=dirs[i],cost=near.scores[i]-near.scores[base]
      if(cost>.09)continue
      const wallCost=Math.max(0,wall(x+65*q.x,y+65*q.y)-wall(x,y))
      const utility=r*radial(q.x,q.y)+l*lateral(q.x,q.y)+.32*(q.x*b.x+q.y*b.y)-7*cost-3*wallCost
      if(utility>score){score=utility;best=i}
    }
    return best
  }
  const press=choose(1.9*drive,.55*spin),sweep=choose(clip((d-460)/145),1.85*spin)
  const moves=[base,press===base?-1:press,sweep===base||sweep===press?-1:sweep]
  const features=[1,(d-460)/180,radial(ux-vx,uy-vy)/7,Math.abs(slide)/4-.6,
    Math.abs(theirs)/4-.6,near.pressure-.45,radial(b.x,b.y)].map(v=>Math.round(clip(v)*64)/64)
  return {moves,features}
}
export function probabilities(w,{features:x,moves}){
  const logits=[0,-Infinity,-Infinity]
  for(let i=1;i<3;i++)if(moves[i]!==-1){
    let value=0
    for(let j=0;j<width;j++)value+=w[(i-1)*width+j]*x[j]
    logits[i]=value
  }
  const peak=Math.max(...logits),e=logits.map(q=>Math.exp(q-peak))
  const total=e[0]+e[1]+e[2]
  return e.map(q=>q/total)
}
export function select(p,u){
  if(u===undefined)return p.indexOf(Math.max(...p))
  return u<p[0]?0:u<p[0]+p[1]||!p[2]?1:2
}
export function accumulate(g,f,x,p,id){
  for(let k=1;k<3;k++)for(let j=0;j<width;j++){
    const i=(k-1)*width+j
    g[i]+=((id===k?1:0)-p[k])*x[j]
    f[i]+=p[k]*(1-p[k])*x[j]**2
  }
}

export function createVenture({build,intercept,breakwater,venture:p},side,base){
  if(build.tank!==42||intercept?.mode!=='learned'||breakwater?.future!==0)throw Error('Expected Intercept')
  if(p.fixed===undefined){
    if(!Array.isArray(p.w)||p.w.length!==size||!p.w.every(Number.isFinite))throw Error('Invalid Venture weights')
  }else if(!Number.isInteger(p.fixed)||!names[p.fixed])throw Error('Invalid fixed controller')
  const sampling=p.explore!==undefined
  if(sampling&&(!p.collect||p.fixed!==undefined||!Number.isSafeInteger(p.explore)))throw Error('Invalid exploration')
  const random=sampling?rng(p.explore):null,edge=side*z/2
  const read=camera(side),pulse=rhythm(),bank=field(),params={...defaults,...breakwater}
  const stats={frames:0,active:0,decisions:0,changed:0,chosen:[0,0,0],first:null}
  if(sampling)Object.assign(stats,{g:Array(size).fill(0),f:Array(size).fill(0)})
  let first,last,action,gap=false
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return action
    if(last!==undefined&&f.tick!==last+1)gap=true
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f)
    stats.frames++
    if(gap)return action=a
    const s=read(f,t)?.s
    if(!s)return action=a
    const active=t>=64&&s.d>=175&&s.d<=730
    const rows=bank.project(f,s,pulse(f,s),params,!active)
    if(!active)return action=a
    stats.active++
    const near=paths(s,rows.foes,false,params,speed,edge)
    const m=menu(s,a,near,edge)
    if(m.moves[1]<0&&m.moves[2]<0)return action=a
    if(p.collect&&!stats.first)stats.first={t,...m}
    stats.decisions++
    let id=p.fixed
    if(id===undefined){
      const probs=probabilities(p.w,m)
      id=select(probs,random?.())
      if(sampling)accumulate(stats.g,stats.f,m.features,probs,id)
    }else if(m.moves[id]<0)id=0
    stats.chosen[id]++
    if(!id)return action=a
    const {dx,dy}=dirs[m.moves[id]]
    stats.changed++
    return action={...a,dx,dy}
  }
  if(p.collect)act.sample=()=>stats
  return act
}
