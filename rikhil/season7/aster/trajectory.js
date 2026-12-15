import {z} from '../builds.js'
// Predict the bot's own displacement while a command is in transit.
// Both spatial axes share the same ridge regression coefficients. This
// enforces reflection and rotation symmetry before clipping at the map edge.
const taps=7,dim=3+taps
const dot=(a,b)=>{
  let v=0
  for(let j=0;j<dim;j++)v+=a[j]*b[j]
  return v
}
const clip=(x,r)=>Math.min(r,Math.max(-r,x))
function learner(){
  const P=Array.from({length:dim},(_,i)=>{
    const p=new Float64Array(dim)
    p[i]=.5
    return p
  })
  const w=new Float64Array(dim),v=new Float64Array(dim)
  // RLS update with forgetting and a bounded innovation after collisions.
  function update(x,y){
    for(let j=0;j<dim;j++)v[j]=dot(P[j],x)
    const d=.995+dot(x,v),diff=clip(y-dot(x,w),.75)
    for(let i=0;i<dim;i++){
      const k=v[i]/d
      w[i]+=k*diff
      for(let j=0;j<dim;j++)P[i][j]=(P[i][j]-k*v[j])/.995
    }
  }
  return {update,predict:x=>dot(w,x)}
}

// DiepCustom's Arena.ARENA_PADDING extends Object.keepInArena() by 200
// world units on each side. The first study used the nominal map edge.
export const padding=200*z
export function trajectory(edge,mode='learned'){
  if(!Number.isFinite(edge)||edge<=0||!['learned','damped','history','rim','map','aim','free'].includes(mode))
    throw Error('Invalid displacement model')
  const bound=mode==='free'?Infinity:edge+(['rim','map'].includes(mode)?padding:0)
  const targetEdge=['map','aim'].includes(mode)?edge+padding:edge
  const queue=[],moves=[],models=new Map(),reported=new Map()
  let prior,last,prediction
  function side(v,old,aim,axis){
    const x=new Float64Array(dim)
    x[0]=v/7
    x[1]=clip((v-old)/2,2)
    x[2]=aim
    if(mode!=='history')for(let i=0;i<moves.length;i++)x[3+i]=moves[i][axis]
    return x
  }
  function observe(s,a){
    if(last===s.t)return prediction
    if(last!==undefined&&s.t<last)throw Error('Unordered trajectory stream')
    last=s.t
    // Mature only predictions whose destination is visible now. A skipped
    // observation never supplies a label for an earlier point in time.
    for(let i=queue.length-1;i>=0;i--){
      const q=queue[i]
      if(q.end>s.t)continue
      queue.splice(i,1)
      if(q.end!==s.t)continue
      const dx=s.x-q.x,dy=s.y-q.y
      if(q.keep){
        const k=reported.get(q.h)??{n:0,linear:0,corrected:0,square:0,baseSquare:0}
        const e=Math.hypot(q.h*q.u-dx,q.h*q.v-dy),b=Math.hypot(q.h*q.ux-dx,q.h*q.uy-dy)
        k.n++
        k.linear+=b
        k.corrected+=e
        k.square+=e*e
        k.baseSquare+=b*b
        reported.set(q.h,k)
      }
      q.model.update(q.fx,(dx/q.h-q.ux)/7)
      q.model.update(q.fy,(dy/q.h-q.uy)/7)
    }
    // Feed commands strictly older than the one being considered. Aim
    // direction here is the previous pilot suggestion, never a future turn.
    const fx=side(s.ux,prior?.ux??s.ux,prior?.ax??0,0)
    const fy=side(s.uy,prior?.uy??s.uy,prior?.ay??0,1)
    const norm=Math.hypot(a.dx,a.dy)||1,angle=Math.atan2(540*a.aimY,960*a.aimX)
    moves.unshift([a.dx/norm,a.dy/norm])
    if(moves.length>taps)moves.pop()
    prior={ux:s.ux,uy:s.uy,ax:a.fire?Math.cos(angle):0,ay:a.fire?Math.sin(angle):0}
    prediction=s
    if(!s.half||s.c.points<3||s.c.offset<3||s.c.offset>12)return s
    // A sampled command can control either of two adjacent release times.
    // The nearest measured end of the interval is an even tick.
    const h=2*Math.round((s.c.offset-.5)/2)
    if(!models.has(h))models.set(h,learner())
    const model=models.get(h)
    const predict=(x,p,v)=>{
      const delta=mode==='damped'?v*(9*(1-.9**h)/h-1):7*model.predict(x)
      if(mode==='aim')return v
      return (clip(p+h*(v+clip(delta,4.5)),bound)-p)/h
    }
    const u=predict(fx,s.x,s.ux),v=predict(fy,s.y,s.uy)
    const keep=s.t>=64&&s.c.points>=4
    queue.push({x:s.x,y:s.y,ux:s.ux,uy:s.uy,fx,fy,u,v,model,h,end:s.t+h,keep})
    if(keep)prediction={...s,ux:u,uy:v}
    return prediction
  }
  return {observe,targetEdge,metrics:()=>Object.fromEntries([...reported].map(([k,v])=>[k,{...v}]))}
}
