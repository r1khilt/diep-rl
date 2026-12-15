import {instrument} from './view.js'

export const width=36
export const defaults={interval:56,duration:10,limit:1,risk:.35,threshold:.02}
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export function features(q,f,age,change){
  const {s,full,delayed,kind,radial,dodge,edge,action,base}=q
  const {nx,ny,x,y,vx,vy,ux,uy,rx,ry,d,group,t}=s
  const lateral=a=>(nx*a.dy-ny*a.dx)/(Math.hypot(a.dx,a.dy)||1)
  const lane=s.features(0,0)
  return [
    1,Number(kind==='stable'),Number(kind==='jitter'),f.healthFraction*2-1,Math.exp(-age/40),change*3,
    (t-650)/650,(d-330)/220,radial,dodge,lateral(action),lateral(base),
    (nx*ux+ny*uy)/6,(nx*uy-ny*ux)/6,(nx*vx+ny*vy)/6,(nx*vy-ny*vx)/6,
    (edge-Math.max(Math.abs(x),Math.abs(y)))/325,(edge-Math.max(Math.abs(x+rx),Math.abs(y+ry)))/325,
    (delayed?.group??group)/5,Math.sin(t*Math.PI/8),Math.cos(t*Math.PI/8),
    ...lane.slice(28,36),Number(!!full?.burst),(full?.pressure??0)/2,(full?.threat??0)/2,
    (full?.next??0)/18,(delayed?.matched??0)/20,(delayed?.delay??0)/6,
    Number(!!full?.aim)
  ].map(a=>clip(a,2))
}
function estimate(w,x){
  let value=0
  for(let i=0;i<x.length;i++)value+=w[i]*x[i]
  return value
}
export function predict(model,x,risk){
  let sum=0,sq=0
  for(const w of model){
    const v=estimate(w,x)
    sum+=v;sq+=v*v
  }
  const mean=sum/model.length
  return mean-risk*Math.sqrt(Math.max(0,sq/model.length-mean*mean))
}

export function createVeto(weights,side,pilot){
  const p={...defaults,...weights.veto},view=instrument(weights,side,pilot)
  let last,action,report,next=0,used=0,ordinal=0,until=-Infinity,health=1,damage=-Infinity,change=0,mode
  const act=f=>{
    if(!f?.alive)return view(f).action
    if(last===f.tick)return action
    const dt=last===undefined?1:f.tick-last
    last=f.tick
    const q=view(f),{t,kind,base}=q
    if(f.healthFraction<health)damage=t
    change=change*.975**dt+Math.max(0,health-f.healthFraction)
    health=f.healthFraction
    action=q.action
    if(!kind||p.enabled&&!p.enabled.includes(kind)||mode&&mode!==kind)until=-Infinity
    mode=kind
    if(!kind||p.enabled&&!p.enabled.includes(kind))return action
    if(t>=next&&used<p.limit&&q.radial>.15&&q.radial-q.dodge>.45){
      const at=ordinal++
      next=t+p.interval
      if(p.target===undefined||at===p.target){
        const x=features(q,f,t-damage,change)
        const value=p.model?predict(p.model,x,p.risk):0
        const veto=p.constant??(value>p.threshold)
        if(veto){used++;until=t+p.duration}
        if(p.collect)report={x,kind,at,value,veto}
      }
    }
    if(t<until)action={...action,dx:base.dx,dy:base.dy}
    return action
  }
  if(p.collect)act.pull=()=>{const q=report;report=undefined;return q}
  return act
}
