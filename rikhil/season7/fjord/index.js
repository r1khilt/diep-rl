// Two independent choices of movement while the frozen pilot retains aim.
// Everything in the history is measured on or before the decision frame.
import {DIM,FEATURES,OBJECTS,WIDTH} from '../memory/observe.js'
import {compile} from '../memory/network.js'
import {residual} from '../gyre/policy.js'
import {gauge} from '../knot/gauge.js'

export const labels=['Pilot','Wide','Close']
export const length=6
const quant=x=>Math.max(-120,Math.min(120,Math.round(x*60)))
const norm=Math.hypot

export function encode(f,s,a,rows,near,far,edge,estimate,stage,choice){
  const {x,y,t,d,nx,ny,rx,ry,ux,uy,vx,vy}=s
  const dot=(u,v)=>nx*u+ny*v,cross=(u,v)=>nx*v-ny*u
  const border=(x,y)=>(edge-Math.max(Math.abs(x),Math.abs(y)))/220
  const phi=Math.atan2(a.aimY*540,a.aimX*960),theta=t*Math.PI/8
  const ok=estimate?.confirmed&&estimate.accepted>=3&&estimate.accepted*2>estimate.n
  const header=[(d-380)/200,f.healthFraction,Math.min(t/600,1),Math.min(2,t/720),
    dot(ux,uy)/7,cross(ux,uy)/7,dot(vx,vy)/7,cross(vx,vy)/7,
    dot(vx-ux,vy-uy)/8,cross(vx-ux,vy-uy)/8,border(x,y),border(x+rx,y+ry),
    dot(x,y)/edge,cross(x,y)/edge,dot(a.dx,a.dy),cross(a.dx,a.dy),
    dot(Math.cos(phi),Math.sin(phi)),cross(Math.cos(phi),Math.sin(phi)),
    near.pressure,far.pressure,Math.min(...near.scores)/4,Math.max(...far.scores),
    Math.sin(theta),Math.cos(theta),+!!ok,ok?estimate.level/7:0,
    rows.allies.length/12,rows.foes.length/12,stage,
    +(choice===0),+(choice===1),+(choice===2),
    ...Array.from(near.scores).filter((_,i)=>i!==4).map(v=>v/4)]
  if(header.length!==FEATURES)throw Error('Unexpected Fjord input width')
  const objects=[]
  for(const ally of [false,true])for(const q of ally?rows.allies:rows.foes){
    if(q.start!==0)continue
    const px=q.x[0],py=q.y[0],u=q.x[1]-px,v=q.y[1]-py
    const dx=px-(ally?rx:0),dy=py-(ally?ry:0),du=u-(ally?vx:ux),dv=v-(ally?vy:uy)
    const r=norm(dx,dy),eta=Math.min(32,Math.max(0,-(dx*du+dy*dv)/(du*du+dv*dv+1)))
    const miss=norm(dx+du*eta,dy+dv*eta)
    const row=[1,ally?1:-1,dot(px,py)/500,cross(px,py)/400,dot(u,v)/28,cross(u,v)/28,
      q.power,q.bank[0],q.bank[6],q.bank[12],q.threat,r/520,eta/20,miss/200,
      dot(dx,dy)/400,cross(dx,dy)/240]
    objects.push({row,rank:r+miss-q.threat*200})
  }
  objects.sort((a,b)=>a.rank-b.rank)
  const all=header.concat(...objects.slice(0,OBJECTS).map(q=>q.row))
  if(all.length>WIDTH||(all.length-FEATURES)%DIM||!all.every(Number.isFinite))
    throw Error('Invalid Fjord camera history')
  return Int8Array.from(all,quant)
}
export function decode(bytes){
  const x=new Float32Array(WIDTH)
  for(let j=0;j<bytes.length;j++)x[j]=bytes[j]/60
  return x
}
export function prediction(nets,history){
  if(!nets?.length||!history.length||history.length>length)throw Error('Empty Fjord prediction')
  const values=[0,0,0]
  for(const model of nets){
    const infer=compile(model)
    let output
    for(const x of history)output=infer(decode(x)).logits
    for(let j=0;j<3;j++)values[j]+=output[j]/nets.length
  }
  if(!values.every(Number.isFinite))throw Error('Non-finite Fjord scores')
  return values
}
export function decide(p,stage,history,choice){
  if(p.fixed)return p.fixed[stage]
  if(p.late&&stage===0)return 0
  if(p.keep&&stage===1)return choice
  const scores=prediction(p.nets[stage],history)
  // The option to hold the wheel stays available at both decisions.
  scores[choice]+=p.margin??0
  return scores.indexOf(Math.max(...scores))
}
export function route(w,router,capture){
  const pilot=w.ballast?.pilot??w
  const arc=pilot.prismarc,id=arc.rules.regular
  const expert=arc.experts[id]
  if(!expert?.breakwater||expert.breakwater.fjord||expert.breakwater.gyre||
    expert.breakwater.future!==0||w.build.tank!==42)throw Error('Expected the unchanged Orbit expert')
  const fjord=capture?{...router,capture}:router
  const override={...expert,breakwater:{...expert.breakwater,fjord}}
  const selected={...pilot,prismarc:{...arc,experts:{...arc.experts,[id]:override}}}
  return w.ballast?{...w,ballast:{...w.ballast,pilot:selected}}:selected
}

export function createFjord(p){
  if(!Array.isArray(p.times)||p.times.length!==2||p.times.some(t=>!Number.isInteger(t))||
      p.times[0]<48||p.times[1]<p.times[0]+64||p.times[1]>1100||p.moves?.length!==2)
    throw Error('Invalid Fjord interventions')
  const watch=gauge(),history=[]
  let stage=0,choice=0,last=-Infinity,at=-Infinity,estimate
  function see(f){if(stage<2)estimate=watch(f)}
  function adjust(motion,f,s,a,rows,near,far,edge){
    const {t}=s
    if(stage<2){
      const act=t>=p.times[stage]&&t>=at+64
      if(t>=last+8||act){
        if(t<=last)throw Error('Repeated Fjord observation')
        history.push(encode(f,s,a,rows,near,far,edge,estimate,stage,choice))
        if(history.length>length)history.shift()
        last=t
      }
      if(act){
        choice=p.capture?p.capture(history,t,stage):decide(p,stage,history,choice)
        if(!Number.isInteger(choice)||!labels[choice])throw Error('Unknown Fjord command')
        at=t
        stage++
        history.length=0
      }
    }
    if(choice===0)return motion
    const v=p.moves[choice-1]
    if(!v.gyre)return {...motion,...v}
    const h=residual(v.gyre,s,near.pressure,far.pressure,f.healthFraction,edge)
    return {...motion,...v,gap:v.gap+h.gap,danger:v.danger*h.avoid,
      hold:v.hold+h.trust,lateral:h.lateral}
  }
  return {see,adjust}
}
