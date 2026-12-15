// Causal calibration of the frozen Undertow trajectory. The only labels
// are later *visible* body positions. No update uses simulator state.
const clip=(v,r)=>Math.min(r,Math.max(-r,v))
const width=6
const inner=(a,b)=>{
  let x=0
  for(let i=0;i<width;i++)x+=a[i]*b[i]
  return x
}
function regressor(){
  const p=Array.from({length:width},(_,i)=>{
    const a=new Float64Array(width)
    a[i]=.14
    return a
  })
  const weights=new Float64Array(width),u=new Float64Array(width)
  return {
    learn(x,y){
      for(let i=0;i<width;i++)u[i]=inner(x,p[i])
      const scale=.99+inner(x,u),error=clip(y-inner(weights,x),1.25)
      for(let i=0;i<width;i++){
        const gain=u[i]/scale
        weights[i]+=gain*error
        for(let j=0;j<width;j++)p[i][j]=(p[i][j]-gain*u[j])/.99
      }
    },
    predict:x=>clip(inner(weights,x),1.25)
  }
}

// Two regressors share parameters across reflected axes. One predicts
// shorter corrections, the other calibrates longer-range motion. The input
// includes the frozen prediction, recent motion, our own motion and edge.
function features(s,q,h){
  const axis=(base,start,guess,v,u)=>[
    clip((guess-base)/220,1.5),clip(v/6,1.5),clip(u/6,1.5),clip((base-start)/640,1.75),
    clip(base/s.edge,1.25),clip((guess-base-h*v)/180,1.5)
  ]
  return [axis(s.a,s.x,q.x,s.u,s.ux),axis(s.b,s.y,q.y,s.v,s.uy)]
}
export function residual(){
  const early=regressor(),late=regressor(),queue=[]
  let last=-Infinity,updates=0
  const adjust=(s,project)=>{
    const t=s.t
    if(!Number.isSafeInteger(t)||t<=last)throw Error('Cinder expects increasing source ticks')
    for(let i=queue.length-1;i>=0;i--){
      const r=queue[i]
      if(r.due>t)continue
      queue.splice(i,1)
      if(!s.seen||t-r.due>2)continue
      const x=s.a-(t-r.due)*s.u,y=s.b-(t-r.due)*s.v
      r.model.learn(r.fx,(x-r.q.x)/100)
      r.model.learn(r.fy,(y-r.q.y)/100)
      updates++
    }
    if(s.seen){
      const h=updates%2?24:16
      if(!queue.length||t-queue.at(-1).start>=4)
        for(const lag of [h,h+24]){
          const q=project(lag),[fx,fy]=features(s,q,lag)
          queue.push({model:lag<=24?early:late,fx,fy,q,due:t+lag,start:t})
        }
    }
    last=t
    return h=>{
      const q=project(h)
      if(!updates||h<=0||!s.known)return q
      const [x,y]=features(s,q,h)
      const mix=clip((h-20)/24-.5,.5)+.5
      const weight=80*Math.min(h/20,1)*Math.exp(-s.age/45)
      const delta=v=>weight*((1-mix)*early.predict(v)+mix*late.predict(v))
      return {x:clip(q.x+delta(x),s.edge),y:clip(q.y+delta(y),s.edge)}
    }
  }
  adjust.stats=()=>({updates,waiting:queue.length})
  return adjust
}
