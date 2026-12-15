// Inference uses only one or two observed frames. Neither unchosen options
// nor their future outcomes are available to this module.
import {header,width,token,units} from './tactics.js'
export const actions=Object.freeze([0,1,3,4,9,11])
export const names=Object.freeze(['flat','mean','attention','memory','both','direct','clone'])
const size=32,count=actions.length
const logistic=x=>1/(1+Math.exp(-x))
const plus=(a,b)=>a.map((v,i)=>v+b[i])
function layer(w,key,input,output,bias=true){
  const gru=key.startsWith('gru.')
  const a=w[gru?key:key+'.weight'],b=bias?w[gru?key.replace('weight','bias'):key+'.bias']:null
  if(!Array.isArray(a)||a.length!==input*output||!a.every(Number.isFinite)||
    bias&&(!Array.isArray(b)||b.length!==output||!b.every(Number.isFinite)))
    throw Error('Invalid Towline layer '+key)
  return x=>{
    const y=new Float64Array(output)
    for(let i=0,p=0;i<output;i++){
      let s=b?b[i]:0
      for(let j=0;j<input;j++)s+=a[p++]*x[j]
      y[i]=s
    }
    return y
  }
}
const clean=x=>{
  if(x.length!==width||!x.every(n=>Number.isInteger(n)&&Math.abs(n)<=126))
    throw Error('Invalid Towline feature bytes')
  return Float64Array.from(x,n=>n/63)
}
export function compile(w,mode){
  if(!names.includes(mode)||!w||typeof w!=='object')throw Error('Expected Towline weights')
  const attended=['attention','both','direct','clone'].includes(mode)
  const recurrent=['memory','both','direct','clone'].includes(mode)
  const base=layer(w,'stem',header,size),post=layer(w,'post',size,size),out=layer(w,'head',size,count)
  const encode=mode!=='flat'&&layer(w,'token',token,size)
  const key=attended&&layer(w,'key',size,size,false),query=attended&&layer(w,'query',size,size,false)
  const ih=recurrent&&layer(w,'gru.weight_ih_l0',size,3*size)
  const hh=recurrent&&layer(w,'gru.weight_hh_l0',size,3*size)
  if(!!ih!==!!w['gru.weight_ih_l0']||!!key!==!!w['key.weight']||!!encode!==!!w['token.weight'])
    throw Error('Mismatched Towline encoder')
  function embedding(raw){
    const x=clean(raw)
    const h=base(x).map(Math.tanh)
    if(!encode)return h
    const q=attended&&query(h),items=[],scores=[]
    for(let j=0;j<units;j++){
      const at=header+j*token
      if(x[at]===0)continue
      if(x[at]!==1)throw Error('Invalid Towline entity mask')
      const item=encode(x.subarray(at,at+token)).map(Math.tanh)
      items.push(item)
      scores.push(q?key(item).reduce((s,v,i)=>s+v*q[i],0)/Math.sqrt(size):0)
    }
    if(!items.length)return h
    const top=Math.max(...scores),rawWeight=scores.map(v=>Math.exp(v-top))
    const total=rawWeight.reduce((a,b)=>a+b,0)
    for(let j=0;j<items.length;j++){
      const p=rawWeight[j]/total
      for(let i=0;i<size;i++)h[i]+=items[j][i]*p
    }
    return h
  }
  return inputs=>{
    if(!Array.isArray(inputs)||inputs.length<1||inputs.length>2)
      throw Error('Expected one or two Towline observations')
    let h
    if(!ih)h=embedding(inputs.at(-1))
    else{
      const state=new Float64Array(size)
      for(const x of inputs){
        h=embedding(x)
        const a=ih(h),b=hh(state)
        for(let i=0;i<size;i++){
          const r=logistic(a[i]+b[i]),z=logistic(a[size+i]+b[size+i])
          const next=Math.tanh(a[2*size+i]+r*b[2*size+i])
          state[i]=next*(1-z)+z*state[i]
          h[i]+=state[i]
        }
      }
    }
    const logits=out(plus(h,post(h).map(Math.tanh)))
    if(!logits.every(Number.isFinite))throw Error('Invalid Towline outputs')
    return logits
  }
}
export function policy(p){
  const {mode,margin,early,late}=p
  if(!names.includes(mode)||!Number.isFinite(margin)||margin<0||margin>1||
     ![early,late].every(a=>Array.isArray(a)&&a.length===2))
    throw Error('Unsupported Towline model')
  const fold=nets=>nets.map(w=>compile(w,mode))
  const phases=[fold(early),fold(late)]
  return (start,second)=>{
    const t=second?1:0,inputs=second?[start,second]:[start]
    const logits=phases[t].map(f=>f(inputs))
    const values=new Float64Array(count)
    for(const a of logits)for(let i=0;i<a.length;i++)values[i]+=a[i]/logits.length
    const best=values.indexOf(Math.max(...values))
    return values[best]>values[0]+margin?best:0
  }
}
export function controller(p){
  const choose=policy(p)
  let start
  return (x,stage)=>{
    if(stage===0)start=x
    if(!start)throw Error('Missing first decision')
    return actions[choose(start,stage?x:null)]
  }
}
