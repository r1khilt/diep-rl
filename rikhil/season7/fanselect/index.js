// Penta Shot option policy. Only the camera adapter and fixed network
// are used for inference. A development callback can label a single choice.
import {createWild} from '../wild/index.js'
import {z,build as validateBuild} from '../builds.js'
import {observe} from '../vtrace/index.js'
const clip=(v,r=1)=>Math.min(r,Math.max(-r,v))
const release=[0,3,6]
export const names=['alternate','left','right','chase','brake','hook','counter']
export function clock(){
  let previous,delay=2,stride=1,phase=2
  const votes=new Float64Array(8)
  return (f,t)=>{
    const dt=previous===undefined?1:t-previous
    if(dt>1)stride=2
    previous=t
    const shots=f.entities.filter(q=>!q.self&&q.color===2&&q.sides===1&&q.radius===14&&q.x*q.x+q.y*q.y<88**2)
    let group
    if(shots.length===1&&Math.hypot(shots[0].x,shots[0].y)>69)group=0
    if(shots.length===2){
      const [a,b]=shots
      const cross=Math.abs(a.x*b.y-b.x*a.y),dot=a.x*b.x+a.y*b.y
      const g=Math.atan2(cross,dot)*4/Math.PI
      if(Math.abs(g-Math.round(g))<.32&&Math.round(g)>=1&&Math.round(g)<=2)group=Math.round(g)
    }
    if(group!==undefined){
      const i=(t+8-release[group])%8
      if(t>=2&&t<=6&&group===0)delay=t
      votes[i]+=group===0?3:1
      if(votes[i]>votes[phase])phase=i
    }
    const k=(t+delay+8-phase)%8
    let next=0,skip=8
    for(let g=0;g<3;g++){
      const h=(release[g]+8-k)%8
      if(h<skip){next=g;skip=h}
    }
    return {group:next,skip,delay,phase,stride,active:skip<stride}
  }
}

export function readout(model,vec){
  const {mu,scale,weights}=model
  const x=vec.map((v,i)=>clip((v-mu[i])/scale[i],3))
  let best=-Infinity,action=0
  for(let j=0;j<weights.length;j++){
    const w=weights[j]
    let y=w[0]
    for(let i=0;i<x.length;i++)y+=x[i]*w[i+1]
    if(y>best){best=y;action=j}
  }
  return action
}
function history(){
  const slow=Array(9).fill(0)
  let last
  return (s,t,f)=>{
    const v=s.features(0,0),dt=last===undefined?1:t-last
    last=t
    const current=[v[0],v[7],v[8],v[9],v[10],v[30]-v[31],v[32]-v[33],v[34]-v[35],v[2]]
    const k=.94**dt
    for(let j=0;j<slow.length;j++)slow[j]=slow[j]*k+current[j]*(1-k)
    const {nx,ny}=s
    const shots=[0,0,0,0,0,0]
    for(const o of f.entities){
      if(o.self||o.sides!==1||o.color!==2&&o.color!==15)continue
      const side=o.y*nx-o.x*ny,a=o.x*nx+o.y*ny
      if(a<0||a>s.d||Math.abs(side)>110)continue
      const bin=(o.color===2?3:0)+(side< -36?0:side>36?2:1)
      shots[bin]+=1/(1+Math.abs(a-s.d*.5)/120)
    }
    return [...v.slice(0,23),...v.slice(28),...slow,...shots]
  }
}
// Signed lateral offsets at a wall depend on both the incoming direction
// and the rival's velocity. Reflect these terms with the aim correction.
export function targetFeatures(s,v,edge,g,spin,h){
  const {x,y,rx,ry,nx,ny,vx,vy}=s
  const wx=x+rx,wy=y+ry
  const xt=clip((Math.abs(wx)+145-edge)/145),yt=clip((Math.abs(wy)+145-edge)/145)
  const drift=nx*vy-ny*vx
  const future=nx*(clip(wy+vy*h,edge)-wy)-ny*(clip(wx+vx*h,edge)-wx)
  return [...v,g/2,spin*g/2,xt*ny*Math.sign(wx),yt*nx*Math.sign(wy),
    xt*ny*vx/6,yt*nx*vy/6,future/100,drift*h/100,drift*Math.abs(drift)/36,
    drift*v[15]/6,drift*v[9]/6,v[0]*v[8],v[0]*v[12],v[0]*v[22],
    (v[10]-v[47])*v[0],v[0]*(v[25]-v[26]),v[0]*(v[31]-v[33])]
}
export function correction(model,vec){
  const {mu,scale,weights:[w]}=model
  let y=w[0]
  for(let i=0;i<vec.length;i++)y+=clip((vec[i]-mu[i])/scale[i],3)*w[i+1]
  return y
}
export function createFanSelect({build,fanselect},side,choose,trace){
  validateBuild(build.tank,build.stats)
  if(build.tank!==14||build.stats[1]!==7||build.stats[4]!==7)throw Error('Expected full reload and speed Penta Shot')
  const p={option:0,period:16,warm:16,...fanselect}
  for(const [model,n,k] of [[p.model,58,names.length],[p.target,75,1]]){
    if(!model)continue
    if(model.mu?.length!==n||!model.mu.every(Number.isFinite)||
      model.scale?.length!==n||!model.scale.every(x=>Number.isFinite(x)&&x>0)||
      model.weights?.length!==k||!model.weights.every(w=>w.length===n+1&&w.every(Number.isFinite)))
      throw Error('Invalid FanSelect model')
  }
  const wild=createWild({build,wild:p.motion},side)
  const edge=z*side/2,look=observe(edge),timer=clock(),memory=history()
  let first,previous,action,next=0,option=0
  return f=>{
    if(!f?.alive)return {}
    if(previous===f.tick)return action
    previous=f.tick
    const t=f.tick-(first??=f.tick),base=wild(f),s=look(f,t,base),timing=timer(f,t)
    if(!s||t<p.warm)return action=base
    const v=memory(s,t,f)
    if(t>=next&&s.d<760){
      option=choose?choose(v,t):p.model?readout(p.model,v):p.option
      next=t+p.period
    }
    const {x,y,rx,ry,nx,ny,d,ux,uy,vx,vy}=s
    const wave=Math.floor(t/8)%2?1:-1
    const spin=option===1||option===5?1:option===2||option===6?-1:wave
    const hook=option===5||option===6
    const press=p.edge?clip((Math.max(Math.abs(x),Math.abs(y))+230-edge)/160):0
    const ahead=(option===3?1.5:option===4?-1.4:hook?.42:0)+press*(p.edge??0)
    const across=hook?1.6*spin:option===1||option===2?.8*spin:0
    action={...base}
    if(across||ahead){
      const a=base.dx+ahead*nx-across*ny-.5*(x/edge)**3
      const b=base.dy+ahead*ny+across*nx-.5*(y/edge)**3
      const norm=Math.max(.01,Math.hypot(a,b))
      action.dx=Math.round(a/norm)||0;action.dy=Math.round(b/norm)||0
    }
    const g=timing.group,delay=timing.delay+(timing.active?timing.skip:0)
    const h=Math.max(0,(d-77+g*10-115*(1-Math.exp(-d/275)))/(41*z))
    const lead=delay+(p.lead??(option===3?.9:option===4?.2:hook?.74:.45))*h
    const a=clip(x+rx+vx*lead,edge)-x-ux*(delay-1)
    const b=clip(y+ry+vy*lead,edge)-y-uy*(delay-1)
    const stack=p.stack??(hook?.92:option===4?1.12:1)
    let heading=Math.atan2(b,a)
    if(timing.active&&(p.target||trace)){
      const features=targetFeatures(s,v,edge,g,spin,h)
      trace?.({t,x:features,angle:heading,d,g})
      if(p.target)heading+=clip((p.gain??1)*correction(p.target,features),120)/d
    }
    const angle=heading+spin*g*Math.PI/8*stack+(p.fan??0)*wave/d
    action.aimX=.55*Math.cos(angle);action.aimY=.55*960/540*Math.sin(angle)
    return action
  }
}
