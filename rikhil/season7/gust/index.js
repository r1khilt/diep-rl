// A policy makes repeated decisions on irregular camera feeds. Its exposed
// inputs are a causal history of the visible world and our own commands.
import {z} from '../builds.js'
import {fan} from '../prismarc/index.js'
import {sensor} from '../sextant/sense.js'
import {correct} from '../sextant/options.js'
import {steer} from '../haloaim/track.js'
import {lagFilter,slots} from '../drift/filter.js'
import {compile} from '../memory/network.js'
import {FEATURES,DIM,OBJECTS,WIDTH} from '../memory/observe.js'

export const actions=['Pilot','Align','Lead','Cut','Orbit','Range','Pursue',
  'Cushion','Push','Slide','Rush']
const clip=(v,m=2)=>Math.max(-m,Math.min(v,m))
const quantize=v=>Math.round(60*clip(v))
const normalize=v=>v/60
export function decode(a){
  if(a.length<FEATURES||a.length>WIDTH||(a.length-FEATURES)%DIM!==0)throw Error('Incomplete Gust observation')
  const x=new Float32Array(WIDTH)
  for(let i=0;i<a.length;i++)x[i]=normalize(a[i])
  return x
}
export function scene(s,l,a,health,heat,last,largest){
  const {nx,ny,d,x,y,ux,uy,vx,vy,age,t,dt,edge,gapped,full,turn,shots}=s
  const forward=(u,v)=>nx*u+ny*v,side=(u,v)=>nx*v-ny*u
  const phi=Math.atan2(a.aimY*540,a.aimX*960)
  const seq=shots.map(q=>{
    const ox=q.x-x,oy=q.y-y,du=q.u-ux,dv=q.v-uy
    const r=Math.max(1,Math.hypot(ox,oy)),approach=-(du*ox+dv*oy)/r
    const h=Math.max(0,Math.min(40,r*approach/(du*du+dv*dv+1)))
    const miss=Math.hypot(ox+du*h,oy+dv*h)
    const values=[1,forward(ox,oy)/520,side(ox,oy)/370,r/680,
      forward(du,dv)/29,side(du,dv)/29,forward(q.u,q.v)/29,side(q.u,q.v)/29,
      h/22,miss/260,approach/26,(q.r-10)/10,Math.min(5,q.steps)/5,
      +(q.sides===3),+(q.r===14),+(q.r===10)]
    return {rank:r-6*approach+.55*miss-6*q.r,values,miss,h}
  }).sort((a,b)=>a.rank-b.rank)
  const first=seq[0]
  const header=[
    (d-460)/390,age/12,health,heat*5,Math.min(1,t/450),
    forward(ux,uy)/7,side(ux,uy)/7,forward(vx,vy)/7,side(vx,vy)/7,turn/3,
    forward(x,y)/edge,side(x,y)/edge,(edge-Math.max(Math.abs(x),Math.abs(y)))/440,
    forward(a.dx,a.dy),side(a.dx,a.dy),
    forward(Math.cos(phi),Math.sin(phi)),side(Math.cos(phi),Math.sin(phi)),
    shots.length/13,(first?.miss??600)/300,(first?.h??40)/20,
    gapped/Math.max(1,gapped+full),l.mean/7,(dt-1)/3,largest/6,
    +(s.family==='heavy'),+(s.family==='spin'),+(s.family==='rapid'),+(s.family==='split'),
    l.matches/12
  ]
  for(let i=0;i<actions.length;i++)header.push(+(last===i))
  if(header.length!==FEATURES)throw Error('Invalid Gust state')
  const out=header.concat(...seq.slice(0,OBJECTS).map(o=>o.values)).map(quantize)
  if(!out.every(Number.isSafeInteger))throw Error('Invalid camera feature')
  return Int8Array.from(out)
}
const move=[
  {gap:110,drive:5,avoid:3,slide:.7,turn:33,margin:14,hold:.12},
  {gap:370,drive:2.8,avoid:12,slide:3.1,turn:72,margin:21,hold:.24},
  {gap:60,drive:6,avoid:.7,slide:0,turn:30,margin:8,hold:.05}
]
// Project forward at several plausible delivery delays. Score each
// candidate across the corresponding fan widths. Close targets have a
// larger angular margin, and may admit the same command for multiple slots.
export function intercept(s,l,raw,lead){
  const top=slots(l,{sharp:.85,width:1,center:1.2}).slice(0,4)
  if(!top.length)return raw
  const {x,y,ux,uy,vx,vy,rx,ry,edge,d}=s
  const paths=[],angles=[Math.atan2(raw.aimY*540,raw.aimX*960)]
  for(const {h,g,weight} of top){
    const eta=h+lead*Math.max(0,d-130)/18
    const a=clip(x+rx+eta*vx,edge)-x-ux*(h-1)
    const b=clip(y+ry+eta*vy,edge)-y-uy*(h-1)
    const phi=Math.atan2(b,a),step=g*Math.PI/12
    const v=phi+step,w=phi-step
    paths.push({v,w,weight,precision:Math.min(110,Math.hypot(a,b)**2/(2*(55+eta*1.75)**2))})
    angles.push(v)
    if(g)angles.push(w)
  }
  let best=-Infinity,angle=angles[0]
  for(const theta of angles){
    let total=0
    for(const {v,w,weight,precision} of paths){
      const gain=Math.max(Math.cos(theta-v),Math.cos(theta-w))
      total+=weight*Math.exp(2*precision*(gain-1))
    }
    if(total>best){angle=theta;best=total}
  }
  return {...raw,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}
export function act(code,s,l,raw){
  if(!code||!s||s.age>18||s.d<58||!raw.fire)return raw
  if(code<7)return correct(s,l,raw,code)
  const facing=intercept(s,l,raw,code===9?.85:.52)
  if(code===7)return facing
  // The lateral option keeps the pilot's aim, so the action set can
  // express a movement-only response as well as two joint responses.
  const track={...s,shots:s.shots.filter(q=>q.steps>0)}
  return steer(track,code===9?raw:facing,{...move[code-8],delay:Math.round(l.mean)})
}
// The value head and the mean advantage cancel in action differences.
// Defer to a designated action unless the ensemble sees a clear gain.
export function decide(scores,margin=0,fallback=0){
  if(!Number.isSafeInteger(fallback)||!actions[fallback]||scores.length!==actions.length||
    !scores.every(Number.isFinite)||!Number.isFinite(margin)||margin<0)throw Error('Invalid Gust decision')
  const k=scores.indexOf(Math.max(...scores))
  return scores[k]>scores[fallback]+margin?k:fallback
}
export function predictor({nets,margin=0,fallback=0}){
  if(!Array.isArray(nets)||nets.length<1||nets.length>8||!Number.isFinite(margin)||margin<0)
    throw Error('Invalid Gust Q ensemble')
  const models=nets.map(compile)
  return packed=>{
    const x=decode(packed),scores=new Float64Array(actions.length)
    for(const fn of models){
      const q=fn(x).logits
      for(let i=0;i<scores.length;i++)scores[i]+=q[i]/models.length
    }
    return decide(scores,margin,fallback)
  }
}
export function createGust(cfg,side,base,policy){
  const {stride=56}=cfg
  if(!Number.isInteger(stride)||stride<12||stride>240)throw Error('Invalid Gust interval')
  const choose=policy??(cfg.constant===undefined?predictor(cfg):()=>cfg.constant)
  const lag=lagFilter(),watch=sensor(side*z/2)
  // Optional. Once a Spread Shot pattern appears, preserve the specialist
  // already selected inside the frozen pilot for the remainder of the duel.
  const detect=cfg.keepMirror?fan():null
  let defer=false
  let prev,result,choice=0,visits=0,changes=0,next=28,maxGap=0,health=1,heat=0
  const apply=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===prev)return result
    prev=f.tick
    const a=base(f)
    if(detect&&(defer||detect(f))){
      defer=true
      return result=a
    }
    const l=lag.observe(f),s=watch(f,l)
    heat=heat*.95**l.dt+Math.max(0,health-f.healthFraction)
    health=f.healthFraction
    maxGap=Math.max(maxGap,l.dt)
    if(s&&s.t>=next&&s.age<=4&&s.gapped>=3&&s.full>=2&&maxGap>=3&&a.fire){
      const packed=scene(s,l,a,health,heat,visits?choice:-1,maxGap)
      choice=choose(packed,s.t,visits)
      if(!Number.isSafeInteger(choice)||!actions[choice])throw Error('Illegal Gust option')
      visits++
      next=s.t+stride
    }
    const command=act(choice,s,l,a)
    if(command!==a)changes++
    return result=lag.remember(l,command)
  }
  apply.sample=()=>({visits,changes})
  return apply
}
