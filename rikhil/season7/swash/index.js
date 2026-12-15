// Inference at the first two-tick mirror decision, once per duel.
// Output logit 3*i+j describes the joint result of continuing (i) and
// switching (j), in loss/draw/win order on both axes.
import {encode,steps,channels} from './observe.js'
const width=16,dim=channels.length
const sigmoid=x=>1/(1+Math.exp(-x))
const sum=x=>x.reduce((s,v)=>s+v,0)
function softmax(scores){
  const peak=Math.max(...scores),p=scores.map(x=>Math.exp(x-peak)),z=sum(p)
  return p.map(x=>x/z)
}
function line(w,b,x,n){
  if(!w||w.length!==x.length*n||b&&b.length!==n)throw RangeError('Incompatible Swash model')
  const out=new Float32Array(n)
  for(let i=0,k=0;i<n;i++){
    let v=b?b[i]:0
    for(let j=0;j<x.length;j++)v+=w[k++]*x[j]
    out[i]=v
  }
  return out
}
export function logits(net,x){
  if(x.length!==steps*dim||!x.every(a=>Number.isInteger(a)&&Math.abs(a)<=120))
    throw RangeError('Invalid camera prefix')
  const w=net.weights
  const layer=(id,x,n=width)=>line(w[id+'.weight'],w[id+'.bias'],x,n)
  const gru=!!w['cell.weight_ih_l0']
  const hidden=new Float32Array(width),history=[]
  for(let t=0;t<steps;t++){
    const input=Float32Array.from(x.slice(t*dim,(t+1)*dim),a=>a/60)
    const h=layer('stem',input).map(Math.tanh)
    if(gru){
      const a=line(w['cell.weight_ih_l0'],w['cell.bias_ih_l0'],h,3*width)
      const b=line(w['cell.weight_hh_l0'],w['cell.bias_hh_l0'],hidden,3*width)
      for(let i=0;i<width;i++){
        const r=sigmoid(a[i]+b[i]),z=sigmoid(a[i+width]+b[i+width])
        const candidate=Math.tanh(a[i+2*width]+r*b[i+2*width])
        hidden[i]=z*hidden[i]+(1-z)*candidate
        h[i]+=hidden[i]
      }
    }
    history.push(h)
  }
  const last=history.at(-1)
  if(w['query.weight']){
    const q=layer('query',last)
    const weights=softmax(history.map(h=>{
      const k=layer('key',h)
      return k.reduce((s,v,i)=>s+v*q[i],0)/Math.sqrt(width)
    }))
    const values=history.map(h=>layer('value',h))
    for(let j=0;j<width;j++)last[j]+=weights.reduce((s,v,i)=>s+v*values[i][j],0)
  }
  const output=Array.from(layer('head',last,9))
  if(!output.every(Number.isFinite))throw Error('Nonfinite output')
  return output
}
export function predict(nets,x){
  if(!Array.isArray(nets)||!nets.length)throw Error('Swash needs at least one fit')
  let gain=0,risk=0
  for(const net of nets){
    const p=softmax(logits(net,x))
    for(let k=0;k<9;k++){
      const i=Math.floor(k/3),j=k%3
      gain+=p[k]*(j-i)/2
      risk+=p[k]*(Number(j===0)-Number(i===0))
    }
  }
  return [gain/nets.length,risk/nets.length]
}
// A negative prediction means the older pilot is preferred. Keep the
// deployed two-tick expert whenever there is no clear difference.
export function choose({risk,margin},[gain,extra]){
  if(![risk,margin,gain,extra].every(Number.isFinite)||risk<0||margin<0)throw RangeError('Invalid Swash decision')
  return gain-risk*extra < -margin?'Keep':'Gyrehalf'
}
export function route(p,prefix,current,side){
  return choose(p,predict(p.nets,encode(prefix,current,side)))
}
