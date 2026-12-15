import {reinforce} from './reinforce.js'
import {geometry,predict,pressure} from './features.js'
import {build as legal,accel,z} from '../builds.js'
import {createQuay,associate} from '../quay/index.js'
const k=1/.9
const dirs=Array.from({length:8},(_,j)=>{
  const dx=Math.round(Math.cos(j*Math.PI/4))||0,dy=Math.round(Math.sin(j*Math.PI/4))||0
  const d=Math.hypot(dx,dy)
  return {dx,dy,x:dx/d,y:dy/d}
})
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const drag=t=>9*(1-.9**t)
const coast=Array.from({length:64},(_,t)=>drag(t))
export const defaults={trust:.4,avoid:4,cross:1,range:605,axis:'near',ahead:21,coast:20,
  shove:1.7,ceiling:1,wall:1,sweep:0,horizon:24,until:1e6,start:0}
export function watch(){
  let first,prev,target,prior=[],axis,sign
  return f=>{
    const t=f.tick-(first??=f.tick),x=f.gridX*k,y=f.gridY*k,h=prev?t-prev.t:1
    const u=prev?(x-prev.x)/h:0,v=prev?(y-prev.y)/h:0
    prev={x,y,t}
    const row=[],rounds=[],team=[]
    let body
    for(const o of f.entities){
      if(o.self||o.sides!==1)continue
      const q={x:x+o.x*k,y:y+o.y*k,u:0,v:0,r:o.radius,friend:o.color===2,birth:t}
      if(q.friend&&q.r===16){team.push(q);row.push(q)}
      if(o.color!==15)continue
      if(q.r===31)body=q
      else if([9,13,16].includes(q.r)){rounds.push(q);row.push(q)}
    }
    associate(row,prior,h);prior=row
    if(body){
      const dt=target?t-target.birth:100
      if(dt<7){
        const w=1-.47**dt
        body.u=target.u*(1-w)+w*(body.x-target.x)/dt
        body.v=target.v*(1-w)+w*(body.y-target.y)/dt
      }
      target=body
      if(!axis){
        axis=Math.abs(body.y-y)*1.6>Math.abs(body.x-x)?'y':'x'
        sign={x:Math.sign(x-body.x)||1,y:Math.sign(y-body.y)||1}
      }
    }
    if(!target)return
    const age=t-target.birth
    const a=target.x+Math.min(age,14)*target.u,b=target.y+Math.min(age,14)*target.v
    const d=Math.max(1,Math.hypot(x-a,y-b)),nx=(a-x)/d,ny=(b-y)/d
    return {t,x,y,u,v,a,b,vx:target.u,vy:target.v,d,nx,ny,axis,sign,age,team,rounds}
  }
}

function strip(s,p,base,edge,speed){
  const {x,y,u,v,a,b,vx,vy,d,nx,ny,rounds}=s
  const t=p.ahead,r=coast[t],thrust=speed*(t-2-coast[t-2])
  const X=clip(a+vx*t*.75,edge),Y=clip(b+vy*t*.75,edge)
  const axis=p.axis==='near'?s.axis:p.axis,vertical=axis==='y'
  const sign=s.sign[axis],gap=vertical?p.range:p.range+440
  const risk=new Float64Array(8)
  for(const q of rounds){
    const A=q.x-x,B=q.y-y
    if(!q.known||A*A+B*B>540**2||A*q.u+B*q.v>0)continue
    const cruise=Math.min(1,18/Math.max(1,Math.hypot(q.u,q.v)))
    const peak=new Float64Array(8)
    for(let j=3;j<=p.horizon;j+=3){
      const c=coast[j],g=c+cruise*(j-c),m=speed*(j-2-coast[j-2])
      const ex=A+g*q.u-c*u,ey=B+g*q.v-c*v
      if(ex*ex+ey*ey>(m+95)**2)continue
      for(let i=0;i<8;i++){
        const right=dirs[i]
        const err=((ex-m*right.x)**2+(ey-m*right.y)**2)/(q.r===13?57:52)**2
        if(err<2)peak[i]=Math.max(peak[i],(1-j/48)*(2-err)/(.4+err))
      }
    }
    for(let i=0;i<8;i++)risk[i]+=peak[i]
  }
  let best=-Infinity,pick
  for(const [i,q] of dirs.entries()){
    const rx=x+u*r+thrust*q.x,ry=y+v*r+thrust*q.y
    const dx=clip(rx,edge)-X,dy=clip(ry,edge)-Y
    const error=sign*(vertical?dy:dx)-gap
    const transverse=vertical?dx:dy
    const lateral=ny*q.x-nx*q.y
    const gain=p.trust*(base.dx*q.x+base.dy*q.y)-p.avoid*risk[i]
      -Math.abs(error)*(error>0?p.ceiling:p.shove)/100-p.cross*Math.abs(transverse)/190
      -p.wall*Math.max(0,Math.abs(rx)-edge+38,Math.abs(ry)-edge+38)/65+p.sweep*Math.abs(lateral)
    if(gain>best){best=gain;pick=q}
  }
  return {...base,dx:pick.dx,dy:pick.dy}
}
export function createPincer({build,quay,pincer},side,trace){
  legal(build.tank,build.stats)
  if(build.tank!==52)throw Error('Pincer requires Factory')
  const base=createQuay({build,quay},side),observe=watch()
  let p={...defaults,...pincer},chosen=false,armed=false
  const edge=side*z/2,speed=10*accel(build.stats[0])
  let previous,action
  return f=>{
    if(!f?.alive)return {}
    if(previous===f.tick)return action
    previous=f.tick
    const move=base(f),s=observe(f)
    if(!s)return action=move
    if(!chosen&&!p.arm&&(trace||p.model)){
      chosen=true
      const x=geometry(s,edge)
      trace?.(x)
      if(p.model){
        const config=p.actions[predict(p.model,x)]
        p=config?{...defaults,...config}:{...defaults,until:0}
      }
    }
    if(p.arm&&!armed&&s.t>=24&&s.t<=96&&s.t%24===0&&s.age<=5&&s.team.length&&s.rounds.length){
      const vec=pressure(s,f,edge)
      trace?.(vec)
      armed=true
      const j=p.arm.model?predict(p.arm.model,vec):p.arm.action
      p={...p,launch:p.arm.actions[j]}
    }
    const result=s.age>p.coast||s.t>=p.until||s.t<p.start?move:strip(s,p,move,edge,speed)
    return action=p.launch?reinforce(s,p.launch,result):result
  }
}
