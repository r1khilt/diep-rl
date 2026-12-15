import {camera,place,actions,warm,step,scale,width} from '../parallax/index.js'

export const horizon=3*step
export function center(y){
  const mean=y.reduce((s,v)=>s+v,0)/y.length
  return y.map(v=>v-mean)
}
export function choose(scores,margin=0){
  let best=0
  for(let i=1;i<scores.length;i++)if(scores[i]>scores[best])best=i
  return scores[best]-scores[0]>margin?best:0
}

export function compile({hidden:h,weights,offset}){
  if(!Number.isInteger(h)||h<2||h>128)throw Error('Invalid Contrast width')
  function tensor(k,n){
    const w=Float32Array.from(weights[k])
    if(w.length!==n||!w.every(Number.isFinite))throw Error('Invalid tensor '+k)
    return w
  }
  const a=tensor('input.weight',h*width),b=tensor('input.bias',h)
  const w=tensor('readout.weight',actions.length*h),u=tensor('readout.bias',actions.length)
  if(offset.length!==actions.length||!offset.every(Number.isFinite))throw Error('Invalid intercept')
  const hidden=new Float32Array(h)
  return x=>{
    for(let i=0,k=0;i<h;i++){
      let v=b[i]
      for(let j=0;j<width;j++)v+=a[k++]*x[j]/scale
      hidden[i]=Math.tanh(v)
    }
    const scores=Array(actions.length)
    for(let i=0,k=0;i<actions.length;i++){
      let v=u[i]+offset[i]
      for(let j=0;j<h;j++)v+=w[k++]*hidden[j]
      scores[i]=v
    }
    return center(scores)
  }
}

// The simulator can override one decision for a paired experiment. Deployment
// receives only the public camera and the normal frozen pilot.
export function createContrast({build,contrast:p},side,pilot,experiment){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Ribbon build')
  const read=camera(side),score=p.model&&compile(p.model)
  if(!experiment&&!score&&!actions[p.constant])throw Error('Missing Contrast policy')
  const counts=actions.map(()=>0)
  let initial,last,action,code=0,at=-Infinity,frames=0,changed=0,released=0
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return action
    last=f.tick
    const base=pilot(f),t=f.tick-(initial??=f.tick),state=read(f,t)
    frames++
    if(t>=warm&&(t-warm)%horizon===0&&state&&state.s.d<=620){
      at=t
      const x=state.encode()
      code=experiment?experiment(x):score?choose(score(x),p.margin):p.constant
      if(!actions[code])throw Error('Bad choice')
      counts[code]++
    }
    action=t-at<step?place(base,state?.s,code):base
    if(p.collect&&action!==base){
      changed++
      if([0,3,6,8,11,14].includes(t%step))released++
    }
    return action
  }
  if(p.collect)act.sample=()=>({counts,changed,frames,released})
  return act
}
