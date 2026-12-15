// All tactics are relative to the visible square and its escorts. They
// preserve the inner pilot's memory even when it loses a steering decision.
import {watch} from '../bastion/index.js'
import {flight} from '../ballast/index.js'
import {z} from '../builds.js'

export const names=['Keep','Rush','Wide','Left','Right','Split','Close','Retreat','Body','Guard','Cross','Screen']
export const header=32,units=6,token=10,width=header+units*token
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const norm=Math.hypot
const at=(x,y)=>Math.atan2(y,x)
const vectors=Array.from({length:8},(_,i)=>{
  const t=i*Math.PI/4
  return {dx:Math.round(Math.cos(t))||0,dy:Math.round(Math.sin(t))||0}
})
function formation(s){
  const {x,y,u,v,nx,ny}=s
  let density=0,lateral=0,approach=0
  const escorts=[]
  for(const q of s.units){
    const a=q.x-x,b=q.y-y,r=norm(a,b)||1,du=q.u-u,dv=q.v-v
    const t=clip(-(du*a+dv*b)/(du*du+dv*dv+1)/24)*24
    const h=Math.max(0,t),dx=a+h*du,dy=b+h*dv,d=norm(dx,dy)
    const w=1/(1+(d/205)**2)/(1+r/400)
    density+=w
    lateral+=w*clip(((b+10*dv)*nx-(a+10*du)*ny)/136)
    approach+=w*clip((a*nx+b*ny)/210)
    escorts.push({q,r,d,w,x:[1,(a*nx+b*ny)/420,(b*nx-a*ny)/260,
      (du*nx+dv*ny)/12,(dv*nx-du*ny)/12,r/660,d/320,h/24,w,+(q.known??false)]})
  }
  escorts.sort((a,b)=>b.w-a.w)
  return {density,lateral,approach,escorts}
}
export function encode(s,a,group,stage,edge,hp,speed,previous){
  const {x,y,nx,ny,d,u,v,vx,vy,sync}=s
  const ax=a.aimX*960,ay=a.aimY*540,aim=norm(ax,ay)||1
  const L=x/edge,T=y/edge,A=s.a/edge,B=s.b/edge
  const data=[stage,hp,d/650,nx,ny,(u*nx+v*ny)/8,(v*nx-u*ny)/8,
    (vx*nx+vy*ny)/8,(vy*nx-vx*ny)/8,
    L,T,A,B,Math.max(Math.abs(L),Math.abs(T)),Math.max(Math.abs(A),Math.abs(B)),
    s.t/250,s.age/12,speed/7,sync.step/3,sync.delay/7,+sync.broken,+sync.aligned,
    group.density/3,group.lateral/2,group.approach/3,s.pellets.length/25,
    a.dx*nx+a.dy*ny,a.dy*nx-a.dx*ny,(ax*nx+ay*ny)/aim,(ay*nx-ax*ny)/aim,
    s.units.length/6,previous/(names.length-1)]
  for(let i=0;i<units;i++)data.push(...(group.escorts[i]?.x??Array(token).fill(0)))
  if(data.length!==width||!data.every(Number.isFinite))throw Error('Invalid Towline observation')
  return Int8Array.from(data,v=>Math.round(clip(v,2)*63))
}
function steer(a,s,g,edge,code){
  const {x,y,d,nx,ny,vx,vy}=s
  const slip=clip((vy*nx-vx*ny)/6)
  let carry=.2,forward=1,across=slip*.6
  const side=Math.sign(g.lateral||nx*a.dy-ny*a.dx||1)
  switch(code){
    case 1:carry=0;across=slip*.74;break
    case 2:forward=clip((d-395)/100);across-=1.1*side;break
    case 3:across+=.83;break
    case 4:across-=.83;break
    case 5:across-=clip(g.lateral*3,1.7);forward-=clip(g.approach*.35,.65);break
    case 6:forward=clip((d-122)/100);across-=side*.7;break
    case 7:forward=-1;across=-side*.57;break
    case 10:across-=side*1.25;forward=clip((d-80)/125);break
    default:return a
  }
  const dx=forward*nx-across*ny+carry*a.dx-.8*(x/edge)**7
  const dy=forward*ny+across*nx+carry*a.dy-.8*(y/edge)**7
  const index=(8+Math.round(at(dx,dy)*4/Math.PI))%8
  const m=vectors[index]
  return m.dx===a.dx&&m.dy===a.dy?a:{...a,...m}
}
function aim(a,s,g,edge,code,speed){
  const {x,y,u,v,sync}=s
  if(!a.fire||!sync.aligned||sync.broken||!sync.active)return a
  const h=sync.delay+sync.skip-1,wing=sync.group*Math.PI/12
  const tx=x+u*h,ty=y+v*h
  const unit=code===9||code===11?g.escorts[0]:null
  const target=unit&&(code===11||unit.d<150)&&unit.r<540?unit.q:
    {x:s.a,y:s.b,u:s.vx,v:s.vy}
  const t=h+.83*flight(norm(target.x-tx,target.y-ty),speed)
  const lead=target===unit?.q?Math.min(t,13):t
  const bearing=at(clip(target.x+target.u*lead,edge)-tx,clip(target.y+target.v*lead,edge)-ty)
  const old=at(a.aimX*960,a.aimY*540)
  const theta=bearing+Math.sign(Math.sin(old-bearing)||1)*wing
  const turn=theta+Math.asin(clip(h*(v*Math.cos(theta)-u*Math.sin(theta))/(.55*960)))
  return {...a,aimX:.55*Math.cos(turn),aimY:.55*960/540*Math.sin(turn)}
}

export function control(base,side,speed,policy,span=82){
  if(!Number.isInteger(span)||span<20||span>240||!Number.isInteger(speed)||speed<0||speed>7||
    !Number.isFinite(side)||side<=0)throw Error('Invalid Towline configuration')
  const look=watch(),edge=side*z/2
  let tick,out,next=14,stage=0,code=0,changed=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(tick===f.tick)return out
    tick=f.tick
    const original=out=base(f)
    const s=look(f)
    if(!s||s.age>8||s.t<14)return out
    if(stage===2&&s.t>=next)return out
    const g=formation(s)
    if(s.t>=next&&stage<2&&s.age===0&&s.units.length){
      const x=encode(s,original,g,stage,edge,f.healthFraction,speed,code)
      code=policy(x,stage,s.t)
      if(!Number.isInteger(code)||!names[code])throw Error('Invalid Towline action')
      next=s.t+span
      stage++
    }
    if(!code||s.t>=next)return out
    out=steer(original,s,g,edge,code)
    if(code>=8)out=aim(out,s,g,edge,code,speed)
    changed+=+(out!==original)
    return out
  }
  act.usage=()=>changed
  return act
}
