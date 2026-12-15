import {flight} from '../ballast/index.js'
import {z} from '../builds.js'
import {groupAt,calibrator} from '../phase/lock.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
// Online prediction of the Factory's displacement. Targets are actual
// later camera positions resolved at the slow build's estimated arrival.
// Learn independent mixtures when the body has room and near a boundary.
export function forecast(edge){
  const prior=[0,.18,.42,.63,.85,1.08]
  const losses=[prior.map(k=>.12*Math.abs(k-.62)),prior.map(k=>.12*Math.abs(k-.62))]
  const pending=[]
  let updates=0,next=-Infinity
  function see(t,x,y){
    for(let i=pending.length-1;i>=0;i--){
      const row=pending[i]
      if(t<row.due)continue
      pending.splice(i,1)
      if(t>row.due+3)continue
      updates++
      const loss=losses[row.bin]
      row.labels.forEach(([a,b],j)=>{
        const lateral=Math.abs(row.nx*(b-y)-row.ny*(a-x))
        loss[j]=.925*loss[j]+.075*Math.min(1,lateral/120)
      })
    }
  }
  function predict(t,h,x,y,u,v,nx,ny,staticLead){
    const bin=+(edge-Math.max(Math.abs(x),Math.abs(y))<155)
    const labels=prior.map(k=>[clip(x+k*h*u,edge-30),clip(y+k*h*v,edge-30)])
    if(t>=next){
      pending.push({due:t+h,labels,bin,nx,ny})
      next=t+3
    }
    if(staticLead!==undefined)return [clip(x+u*h*staticLead,edge-30),clip(y+v*h*staticLead,edge-30)]
    const loss=losses[bin]
    let a=0,b=0,total=0
    labels.forEach(([px,py],j)=>{
      const w=Math.exp(-18*loss[j]);total+=w;a+=w*px;b+=w*py
    })
    return [a/total,b/total]
  }
  return {predict,see,stats:()=>({updates,losses})}
}
export function path(p,level,side,pilot){
  const clock=calibrator(),model=forecast(side*z/2)
  let last,out,first,locked=false,body,prev,changes=0,hand=1
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return out
    const t=f.tick-(first??=f.tick),dt=f.tick-last
    last=f.tick
    const a=out=pilot(f),shots=[],units=[]
    let b
    for(const q of f.entities){
      if(q.self)continue
      if(q.color===2&&q.sides===1&&q.x*q.x+q.y*q.y<73**2)shots.push(q)
      if(q.color!==15)continue
      if(q.sides===4&&q.radius===31)b=q
      if(q.sides===1&&q.radius===17)units.push(q)
    }
    const phase=clock.observe(t,shots)
    const finish=cmd=>out=clock.remember(t,cmd)
    const x=f.gridX,y=f.gridY
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y}
    if(!b)return finish(a)
    if(units.length)locked=true
    const px=x+b.x,py=y+b.y,d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
    const delta=t-body?.t,mix=.69**delta
    const u=delta<=8?mix*body.u+(1-mix)*(px-body.x)/delta:0
    const v=delta<=8?mix*body.v+(1-mix)*(py-body.y)/delta:0
    body={x:px,y:py,t,u,v}
    if(!locked||!a.fire)return finish(a)
    model.see(t,px,py)
    const delay=Math.round(phase.delay),h=delay+Math.round(flight(d,level))
    const [tx,ty]=model.predict(t,h,px,py,u,v,nx,ny,p.fixed)
    if(t<p.start||d<p.range||d>p.max||units.length<p.min)return finish(a)
    const g=groupAt(phase,t,{center:1}),wing=g*Math.PI/12
    if(g>p.wings)return finish(a)
    const angle=Math.atan2(ty-y-uy*(delay-1),tx-x-ux*(delay-1))
    const original=Math.atan2(a.aimY*540,a.aimX*960)
    let lift=0
    for(const q of units)lift+=clip((nx*q.y-ny*q.x)/145)
    if(Math.abs(lift)>.55)hand=Math.sign(lift)
    const near=Math.sign(wrap(original-angle))||1
    const choice=angle+wing*(p.choose?hand*p.choose:near)
    const diff=wrap(choice-original)
    if(Math.abs(diff)>p.bound)return finish(a)
    const theta=original+p.blend*diff
    changes++
    return finish({...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)})
  }
  act.stats=model.stats
  act.usage=()=>changes
  return act
}
