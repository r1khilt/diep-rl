import {z,accel} from '../builds.js'
import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {padding} from '../aster/trajectory.js'
import {scene,predictor} from '../gust/index.js'
import {traps} from './tracker.js'
import strict from '../kittiwake/strict.json' with {type:'json'}

// Macro decisions are sparse. Between decisions the controller replans its
// exact key press on every observation, including changes in visible lanes.
export const stride=96
export const actions=['Pilot','Hold','Close','Coast','Arc','Sweep','Escape','Slip','Breach','Range','Track']
const clip=(x,r=1)=>Math.min(r,Math.max(-r,x))
const configs=[
  null,
  // desired range, approach, turn, trap penalty, pilot weight, retime aim
  [410,3,.2,13,1.1,0],
  [255,3.5,.3,10,1,0],
  [570,2.5,.6,15,1,0],
  [335,2.3,2.9,9,.65,0],
  [310,3.8,2.6,8,.6,.65],
  [475,3,1.75,18,.6,.2],
  [220,4.1,1.4,16,.6,.45],
  [105,5.5,.3,6,.4,.6],
  [395,2,1,7,2,.8],
  [0,0,0,0,0,.6]
]
const coast=Array.from({length:52},(_,i)=>9*(1-.9**i))
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
const speed=10*accel(0)
function steer(s,a,prior,p,hand){
  const [gap,drive,slide,avoid,trust]=p
  const {x,y,nx,ny,ux,uy,d,shots,edge}=s
  const at=clip((d-gap)/105)*drive
  const cross=hand*slide+clip(s.right-s.left,2)
  const mx=at*nx-cross*ny+trust*a.dx,my=at*ny+cross*nx+trust*a.dy
  const delay=Math.round(clip(Math.max(1,s.irregular?s.mean-1:s.c.offset-1),12))
  const m=Math.hypot(prior.dx,prior.dy)||1
  const risk=new Float64Array(9),peak=new Float64Array(9)
  for(const o of shots){
    const trap=o.sides===3&&o.r===12
    const dx=o.x-x,dy=o.y-y
    if(trap&&Math.hypot(dx,dy)>410+9*Math.hypot(o.u,o.v))continue
    peak.fill(0)
    for(let h=3;h<=48;h+=3){
      const free=Math.max(0,h-delay),move=speed*(free-coast[free])
      const commit=speed*(h-coast[h])-move
      const t=trap?coast[h]:h
      const u=dx+t*o.u-coast[h]*ux-commit*prior.dx/m
      const v=dy+t*o.v-coast[h]*uy-commit*prior.dy/m
      const scale=36+o.r+(trap?4:12)
      if(u*u+v*v>(move+2.4*scale)**2)continue
      for(let j=0;j<9;j++){
        const q=dirs[j],r=((u-move*q.x)**2+(v-move*q.y)**2)/(scale*scale)
        peak[j]=Math.max(peak[j],(1-h/71)/(1+r*r*r))
      }
    }
    for(let j=0;j<9;j++)risk[j]+=peak[j]*(trap?1:o.r===14?.73:.44)
  }
  let best=-Infinity,k=4
  for(let i=0;i<9;i++){
    const q=dirs[i]
    const wall=Math.max(Math.abs(x+7*ux+125*q.x),Math.abs(y+7*uy+125*q.y))
    const edgeCost=4*Math.max(0,(wall-edge+60)/100)
    const score=mx*q.x+my*q.y-avoid*risk[i]-edgeCost
    if(score>best){best=score;k=i}
  }
  const {dx,dy}=dirs[k]
  return dx===a.dx&&dy===a.dy?a:{...a,dx,dy}
}

function adjust(s,a,lead,level){
  if(!lead||s.c.points<3)return a
  const weights=s.mass.slice(2)
  if(!s.irregular&&s.c.offset>=2&&s.c.offset<=16){
    weights.fill(0)
    weights[s.c.offset-2]=1
    if(s.half&&s.c.offset<16)weights[s.c.offset-1]=1
  }
  const p={...strict.routes.sampled,lead,stay:.2}
  const {x,y,vx:u,vy:v}=s.target
  return optimize(p,s,{x,y,u,v,t:s.t},a,s.edge,weights,{shift:true},level)
}

export function input(s,a,hp,heat,last){
  const x=scene(s,s,a,hp,heat,last,s.peak)
  const r=[s.t/720,s.left/4,s.right/4,s.blocked/4,+s.gun,+s.escort,s.count/12]
  for(const [j,k] of [4,9,24,25,26,27,28].entries())x[k]=Math.round(60*clip(r[j],2))
  return x
}
export function createBriar(cfg,side,base,stats,policy){
  const {constant,minimum=40,until=3000}=cfg
  if(!Number.isFinite(side)||side<=0||!['0,7,7,7,2,6,4,0','0,7,7,7,5,4,3,0'].includes(stats?.join())||
     cfg.stride!==stride||![minimum,until].every(Number.isSafeInteger)||minimum<28||until<=minimum||until>3000||
     constant!==undefined&&(!Number.isInteger(constant)||!actions[constant]))throw Error('Invalid Briar tactic')
  const choose=policy??(constant===undefined?predictor(cfg):()=>constant)
  const edge=side*z/2+padding,timer=clock(),sense=traps()
  let prior,last,out,active=false,visits=0,changes=0,next=minimum,code=0
  let hp=1,heat=0,hand=1,first=null
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    last=f.tick
    const a=out=base(f),l=timer.observe(f)
    if(!active){
      active=f.entities.some(o=>!o.self&&o.color===15&&o.sides===3&&o.radius===12)
      if(!active){prior=a;return timer.remember(l,a)}
    }
    const s=sense(f,l,edge)
    heat=Math.min(1,heat*.965**l.dt+Math.max(0,hp-f.healthFraction))
    hp=f.healthFraction
    const finish=v=>{
      if(v!==a)changes++
      prior=out=v
      return timer.remember(l,v)
    }
    if(!s||!a.fire||l.t<minimum||l.t>=until||s.d<60)return finish(a)
    if(l.t>=next){
      const data=input(s,a,hp,heat,visits?code:-1)
      code=choose(data,l.t,visits)
      if(!Number.isSafeInteger(code)||!actions[code])throw Error('Unknown Briar action')
      hand=Math.sign(s.right-s.left+.25*(s.nx*a.dy-s.ny*a.dx))||1
      visits++
      first??=l.t
      next=l.t+stride
    }
    const p=configs[code]
    if(!p)return finish(a)
    const move=p[1]?steer(s,a,prior??a,p,hand):a
    return finish(adjust(s,move,p[5],stats[4]))
  }
  act.sample=()=>({active,visits,changes,first})
  return act
}
export const equip=(pilot,cfg)=>({build:pilot.build,pilot,briar:{stride,...cfg}})
export function create({build,pilot,briar},side,factory){
  if(!pilot||pilot.briar||pilot.build?.tank!==42||build?.tank!==42||
     build.stats?.join()!==pilot.build.stats?.join()||!briar||typeof briar!=='object'||
     Array.isArray(briar)||Object.keys(briar).some(k=>!['stride','minimum','until','nets','constant','margin','fallback'].includes(k)))
    throw Error('Invalid Briar pilot')
  return createBriar(briar,side,factory(pilot,side),build.stats)
}
