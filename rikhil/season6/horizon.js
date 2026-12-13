import {tactics} from './opening.js'
export const plays=[null,...tactics,
  {close:-145,turn:.3,caution:1.2,span:48},
  {close:10,turn:.6,caution:1.15,span:48,focus:true},
  {close:90,turn:-.5,caution:.95,span:48,focus:true}]
export function predict(model,x){
  const input=x.map((v,i)=>Math.max(-4,Math.min(4,(v-model.mean[i])/model.sd[i])))
  const scores=plays.map(()=>0)
  for(const net of model.nets){
    let h=input
    for(const [w,b] of net){
      const next=b.slice()
      for(let i=0;i<h.length;i++)if(h[i])for(let j=0;j<b.length;j++)next[j]+=h[i]*w[i][j]
      h=b.length===plays.length?next:next.map(v=>Math.max(0,v))
    }
    for(let j=0;j<h.length;j++)scores[j]+=h[j]/model.nets.length
  }
  return scores
}
export function choose(model,x){
  if(model.corner){
    const [d]=x, wall=x[20], hp=x[18], threats=x[15]
    if(d>430)return 0
    if(hp<.4||threats>=3)return 4
    return wall>.85?1:3
  }
  const scores=predict(model,x)
  if(model.bias)for(let i=0;i<scores.length;i++)scores[i]+=model.bias[i]
  return scores.indexOf(Math.max(...scores))
}
