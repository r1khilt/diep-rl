// Recombine movement and aim from two frozen controllers. The same legal
// build and the same rounded observations are supplied to both experts.
import {createStriker} from '../striker/index.js'
import {z} from '../builds.js'

export const actions=['defend','push','push and fan','defend and focus']
export const columns=['health','recent damage','duration','range','closing','self radial','self lateral',
  'foe radial','foe lateral','foe speed','edge','foe edge','width','incoming','outgoing','balance',
  'near threats','near hits','enemy count','allied count','aim difference','move disagreement','lag']
const clip=x=>Math.max(-2,Math.min(2,x))
export function observe(edge){
  let prev,body,hit=0,lag=0,lastFan=-1e4,vx=0,vy=0,ux=0,uy=0,excluded=false
  return (f,t,defend,push)=>{
    const {gridX:x,gridY:y,healthFraction:hp}=f
    const dt=prev?t-prev.t:1
    if(dt>1)lag=1
    const w=1-.6**dt
    if(prev){
      ux+=w*((x-prev.x)/dt-ux)
      uy+=w*((y-prev.y)/dt-uy)
      hit=hit*.98**dt+Math.max(0,prev.hp-hp)
    }
    prev={t,x,y,hp}
    let count=0,rival
    for(const o of f.entities){
      if(o.self||o.color!==15)continue
      if(o.sides===3||o.sides===4||o.radius===33||o.radius===24)excluded=true
      if(o.sides===1&&o.radius===10)count++
      if(o.sides===1&&o.radius===34)rival=o
    }
    if(count>=3)lastFan=t
    if(rival){
      const a=rival.x+x,b=rival.y+y
      if(body&&t-body.t<5){
        const h=t-body.t
        vx+=w*((a-body.x)/h-vx)
        vy+=w*((b-body.y)/h-vy)
      }else vx=vy=0
      body={t,x:a,y:b}
    }
    if(excluded||t-lastFan>55||!rival)return
    return ()=>{
      const a=rival.x,b=rival.y,d=Math.max(1,Math.hypot(a,b)),nx=a/d,ny=b/d
      const radial=(u,v)=>nx*u+ny*v,lateral=(u,v)=>nx*v-ny*u
      let incoming=0,outgoing=0,near=0,hits=0,ours=0,theirs=0
      for(const o of f.entities){
        if(o.self||o.sides!==1||o.radius>15)continue
        if(o.color===15){
          const r=Math.hypot(o.x,o.y)
          incoming+=Math.max(0,1-r/440)
          if(r<200)near++
          theirs++
        }else if(o.color===2){
          const r=Math.hypot(o.x-a,o.y-b)
          outgoing+=Math.max(0,1-r/440)
          if(r<200)hits++
          ours++
        }
      }
      return [hp,hit*4,t/900,d/600,radial(ux-vx,uy-vy)/8,radial(ux,uy)/6,
        Math.abs(lateral(ux,uy))/6,radial(vx,vy)/6,Math.abs(lateral(vx,vy))/6,Math.hypot(vx,vy)/6,
        (edge-Math.max(Math.abs(x),Math.abs(y)))/320,(edge-Math.max(Math.abs(body.x),Math.abs(body.y)))/320,
        edge/660,incoming/4,outgoing/4,(outgoing-incoming)/4,near/3,hits/3,theirs/20,ours/20,
        Math.hypot(push.aimX-defend.aimX,push.aimY-defend.aimY)*5,
        Math.hypot(push.dx-defend.dx,push.dy-defend.dy)/2,lag].map(clip)
    }
  }
}

export function choose(model,x,threshold=0){
  if(!model)return 0
  const scores=new Float64Array(actions.length)
  for(const tree of model){
    let leaf=tree
    while(leaf.key!==undefined)leaf=x[leaf.key]<leaf.cut?leaf.left:leaf.right
    for(let i=0;i<scores.length;i++)scores[i]+=leaf.values[i]
  }
  let code=0,best=scores[0]+threshold*model.length
  for(let i=1;i<scores.length;i++)if(scores[i]>best){code=i;best=scores[i]}
  return code
}
export function createStudent({build,student},side){
  const {core,attack,model,threshold,stride=80,lottery,epsilon=1}=student
  const defend=createStriker({build,striker:core},side)
  const push=createStriker({build,striker:{...core,...attack}},side)
  const state=observe(side*z/2)
  let start,previous,action,next=0,code=0,index=0,sample
  const act=f=>{
    if(!f?.alive)return {}
    if(f.tick===previous)return action
    previous=f.tick
    start??=f.tick
    const t=f.tick-start,a=defend(f),b=push(f)
    const snapshot=state(f,t,a,b)
    if(!snapshot)return action=a
    if(t>=next){
      const x=snapshot(),greedy=choose(model,x,threshold)
      code=greedy
      if(lottery){
        const u=lottery[index++]
        if(!(u>=0&&u<1))throw Error('Missing training draw')
        if(u<epsilon)code=Math.floor(u*actions.length/epsilon)
        const prob=epsilon/actions.length+(code===greedy?1-epsilon:0)
        sample={x,code,prob}
      }
      next=t+stride
    }
    action=code===0?a:code===1?b:code===2?{...a,dx:b.dx,dy:b.dy}:{...b,dx:a.dx,dy:a.dy}
    return action
  }
  if(lottery)act.pull=()=>{const out=sample;sample=undefined;return out}
  return act
}
