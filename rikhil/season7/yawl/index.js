import {tracking} from '../auk/track.js'
import {guidance} from '../auk/predict.js'
export function sense(coarse=false,strict=true){
 let crowded=false,body,last=-1,kind,paired=0,events=[],first=-50,veto=false,long=0,wide=-50
 return f=>{
  if(kind||f.tick<=last)return kind
  last=f.tick
  const circles=[]
  let b
  for(const q of f.entities){
   if(q.self||q.color!==15||q.sides!==1)continue
   if(q.radius===34)b={x:q.x+f.gridX,y:q.y+f.gridY,t:f.tick}
   if(q.radius===10)circles.push(q)
  }
  if(!b)return
  const dt=f.tick-body?.t
  const x=b.x+(dt<=7?(body.x-b.x)/dt:0)-f.gridX
  const y=b.y+(dt<=7?(body.y-b.y)/dt:0)-f.gridY
  body=b
  if(strict){
   if(f.entities.some(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===14&&Math.hypot(q.x-x,q.y-y)<78))veto=true
   if(circles.filter(q=>Math.hypot(q.x-x,q.y-y)<80).length>=2)crowded=true
  }
  const near=[]
  for(const q of circles){
   const d=Math.hypot(q.x-x,q.y-y)
   if(coarse&&d>=74&&d<=78&&last-wide>=6){long++;wide=last}
   if(d>=46&&d<=78)events.push({d,t:last})
   if(d>=51&&d<=69)near.push(q)
  }
  events=events.filter(a=>last-a.t<=24)
  if(near.length>=3)veto=true
  if(near.length===2&&last-first>=6){
   const [a,c]=near,d=Math.hypot(a.x-c.x,a.y-c.y)
   if(coarse?d>=20&&d<=47:d>=23&&d<=34){paired++;first=last}
  }
  if(coarse)return kind=paired>=2?'Auto5':long>=2?'Streamliner':undefined
  if(veto)return
  if(paired>=2)kind='Auto5'
  if(!crowded&&events.length>=4){
   const bins=new Set()
   for(const {d} of events){
    const i=Math.round((75-d)/6.85)
    if(Math.abs(d-75+i*6.85)<=2.5)bins.add(i)
   }
   if(bins.has(0)&&bins.has(4)&&bins.size>=4)kind='Streamliner'
  }
  return kind
 }
}
import {lead} from './policy.js'
export function createYawl(p,side,prior){
 const lock=sense(),track=tracking(side),guide=p.momentum?guidance({learn:0,carry:1}):lead()
 let last,out,changed=false,kind
 const act=f=>{
  if(!f?.alive)return prior(f)
  if(last===f.tick)return out
  last=f.tick;changed=false
  const base=prior(f),s=track(f)
  kind=lock(f)
  const enabled=kind&&(!p.only||kind===p.only)
  out=guide(f,s,base,p.momentum?!!enabled:enabled&&p.weights?.[kind]?.w)
  if(enabled&&s.seen&&p.drive&&(!p.driveOnly||p.driveOnly===kind)){
   const x=s.body.x-s.x,y=s.body.y-s.y,d=Math.hypot(x,y)||1
   const dx=base.dx+p.drive*x/d,dy=base.dy+p.drive*y/d,n=Math.hypot(dx,dy)||1
   out={...out,dx:Math.round(dx/n),dy:Math.round(dy/n)}
  }
  changed=out.dx!==base.dx||out.dy!==base.dy||out.aimX!==base.aimX||out.aimY!==base.aimY
  return out
 }
 act.changed=()=>changed
 return act
}
