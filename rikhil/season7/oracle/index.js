// A learned option policy above a frozen Overlord pilot. The pilot still sees
// every delivered frame while an option is active. No simulation dependencies.
import {createPilot,clamp} from '../pilot.js'
import {types,z} from '../builds.js'
import {silhouette} from '../guidance.js'
import {layout,workspace,forward} from '../../season4/net.js'

export const actions=['pilot','intercept','cut','left hook','right hook','run','orbit','rush','screen']
export const inputs=40
export const network=hidden=>layout(inputs,hidden,actions.length-1)

// Round observations are projected into an enemy-facing frame. Keep short
// memories of attacks and velocity, including when the rival exits the camera.
function tracker(scale,edge) {
  let prev,last,vx=0,vy=0,hit=0,large=0,stream=0,tri=0
  return (f,t,base)=>{
    const x=f.gridX*scale,y=f.gridY*scale
    const dt=prev?t-prev.t:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    hit=f.healthFraction<prev?.h?1:hit*.95**dt
    prev={x,y,t,h:f.healthFraction}
    let body,heavy=0,drone=0,small=0,near=1000,tx=0,ty=0,pressure=0
    const allies=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===3&&o.radius*scale<16)allies.push(o)
      if(o.color!==15)continue
      const kind=silhouette(o,scale)
      if(kind==='body'||kind==='box'){body=o;continue}
      if(kind==='large')heavy++
      else if(o.sides===3&&o.radius*scale<16)drone++
      else if(o.sides===1&&o.radius*scale<20)small++
      else continue
      const a=o.x*scale,b=o.y*scale,r=Math.hypot(a,b)
      pressure+=Math.max(0,1-r/400)
      if(r<near){near=r;tx=a;ty=b}
    }
    large=heavy?1:large*.986**dt
    stream=Math.max(Math.min(1,small/10),stream*.978**dt)
    tri=drone?1:tri*.986**dt
    if(body){
      const a=x+body.x*scale,b=y+body.y*scale,h=last?t-last.t:100
      if(h<=7){
        const w=1-.48**h
        vx+=w*((a-last.x)/h-vx)
        vy+=w*((b-last.y)/h-vy)
      }else vx=vy=0
      last={t,x:a,y:b}
    }
    if(!last||t-last.t>35)return null
    const age=t-last.t
    const rx=clamp(last.x+vx*Math.min(age,8),edge)-x,ry=clamp(last.y+vy*Math.min(age,8),edge)-y
    const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const dot=(a,b)=>nx*a+ny*b,cross=(a,b)=>nx*b-ny*a
    let mine=1200,front=0,side=0,attack=0,guard=0
    for(const q of allies){
      const a=q.x*scale,b=q.y*scale,r=Math.hypot(rx-a,ry-b)
      if(r<mine)mine=r
      if(r<180)attack++
      if(a*a+b*b<170**2)guard++
      front+=dot(a,b);side+=cross(a,b)
    }
    const n=allies.length
    side/=n||1
    const obs=()=>[
      f.healthFraction,hit,Math.exp(-t/55),Math.min(1,t/450),age/15,(d-500)/300,
      dot(vx,vy)/8,cross(vx,vy)/8,dot(ux,uy)/8,cross(ux,uy)/8,Math.hypot(vx,vy)/8,
      dot(x,y)/edge,cross(x,y)/edge,(edge-Math.max(Math.abs(x),Math.abs(y)))/350,
      (edge-Math.max(Math.abs(x+rx),Math.abs(y+ry)))/350,
      Math.abs(ry)/600,Math.abs(rx)/1050,edge/700,
      large,stream,tri,heavy/2,drone/4,small/15,pressure/3,near/350,dot(tx,ty)/400,cross(tx,ty)/300,
      n/6,front/(n||1)/500,side/200,mine/400,attack/3,guard/4,
      dot(base.dx,base.dy),cross(base.dx,base.dy),
      dot(base.aimX*960*scale-rx,base.aimY*540*scale-ry)/130,
      cross(base.aimX*960*scale-rx,base.aimY*540*scale-ry)/130,
      body?.sides===4?1:0,Math.min(1,Math.abs(cross(vx,vy))/7)
    ].map(a=>clamp(a,2))
    return {x,y,rx,ry,nx,ny,vx,vy,tx,ty,d,near,mine,side,obs}
  }
}

// The movement options pick a flank once per option to avoid oscillation.
// Each curved attack releases its lateral offset as our first drone closes.
function flank({x,y,nx,ny,tx,ty,near,side}){
  const threat=near<350?(nx*ty-ny*tx)*3:0
  return (ny*x-nx*y-threat+side)>=0?1:-1
}
function execute(code,s,base,sign,edge,scale){
  if(!code||!s)return base
  const {x,y,rx,ry,nx,ny,vx,vy,tx,ty,d,near,mine}=s
  const out={...base}
  function steer(a,b){
    const theta=Math.round(Math.atan2(b,a)*4/Math.PI)*Math.PI/4
    out.dx=Math.round(Math.cos(theta))
    out.dy=Math.round(Math.sin(theta))
  }
  function aim(a,b){
    out.aimX=clamp((clamp(x+a,edge)-x)/(960*scale))
    out.aimY=clamp((clamp(y+b,edge)-y)/(540*scale))
    out.fire=true
  }
  if(code<=4){
    const lead=code===1?Math.min(12,2+mine/32):code===2?Math.min(27,6+mine/16):8
    const offset=code<3?0:(code===3?1:-1)*clamp(Math.max(0,mine-170)/240)*320
    aim(rx+vx*lead-ny*offset,ry+vy*lead+nx*offset)
  }else if(code===8){
    if(near<350)aim(tx*.8,ty*.8)
  }else{
    const radial=code===5?-1:code===6?clamp((d-560)/360):1
    const tangent=sign*(code===5?.32:code===6?1.4:.7)
    // Keep a path along the boundary when retreat is blocked.
    const wall=a=>Math.sign(a)*Math.max(0,(Math.abs(a)-edge+130)/130)
    const avoid=near<220?(1-near/220)/(near+1):0
    steer(nx*radial-ny*tangent-wall(x)*1.25-avoid*tx,ny*radial+nx*tangent-wall(y)*1.25-avoid*ty)
  }
  return out
}
export function createOracle({build,oracle},side){
  if(build.tank!==12)throw Error('Oracle requires an Overlord')
  const {core,hidden=24,stride=40,delay=3,margin=.04,ensemble=[],collect,branch}=oracle
  const actor=createPilot({...core,build},side)
  const edge=side*z/2,scale=1/types[build.tank].fieldFactor
  const track=tracker(scale,edge)
  const L=network(hidden),w=workspace(L)
  const nets=ensemble.map(a=>{
    if(a.length!==L.size)throw Error('Invalid Oracle weights')
    return a instanceof Float32Array?a:Float32Array.from(a)
  })
  const values=new Float64Array(L.actions)
  let start,previous,action,code=0,sign=1,next=delay,index=0,report
  function policy(obs){
    values.fill(0)
    for(const theta of nets){
      forward(L,theta,obs,0,w)
      for(let i=0;i<L.actions;i++)values[i]+=w.logits[i]
    }
    let best=0,score=margin*nets.length
    for(let i=0;i<L.actions;i++)if(values[i]>score){score=values[i];best=i+1}
    return best
  }
  const act=f=>{
    if(!f?.alive)return {}
    if(previous===f.tick)return action
    previous=f.tick;start??=previous
    const t=previous-start
    const base=actor(f),s=track(f,t,base)
    if(t>=next&&s){
      const obs=s.obs()
      code=branch?.index===index?branch.code:policy(obs)
      if(collect)report={index,obs,code}
      next=t+stride
      sign=flank(s)
      index++
    }
    action=execute(code,s,base,sign,edge,scale)
    return action
  }
  if(collect)act.pull=()=>{const q=report;report=undefined;return q}
  return act
}
