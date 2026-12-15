// Inference for the exported PyTorch actor. Matrices are row-major.
// The GRU matches PyTorch's reset, update, new gate order.
import {FEATURES,OBJECTS,DIM} from './observe.js'
const tanh=Math.tanh, sigmoid=x=>1/(1+Math.exp(-x))
const arr=n=>new Float32Array(n)
function dense(w,x,b,out,n=x.length){
  for(let i=0,k=0;i<out.length;i++){
    let s=b?b[i]:0
    for(let j=0;j<n;j++)s+=x[j]*w[k++]
    out[i]=s
  }
  return out
}
function squash(x){
  for(let i=0;i<x.length;i++)x[i]=tanh(x[i])
  return x
}
export function compile(spec){
  const {hidden:h,weights,attention,recurrent,depth}=spec
  if(!Number.isInteger(h)||h<4||h%2||h>256)throw RangeError('Invalid model width')
  const state=Object.fromEntries(Object.entries(weights).map(([k,v])=>[k,v instanceof Float32Array?v:Float32Array.from(v)]))
  function layer(key,n=h,m=h){
    const w=state[key+'.weight'],b=state[key+'.bias']
    if(w?.length!==n*m||b&&b.length!==m)throw RangeError('Invalid '+key+' weights')
    const result=arr(m)
    return x=>dense(w,x,b,result,n)
  }
  const stem=layer('stem',FEATURES),ff=layer('ff'),policy=layer('policy',h,11),critic=layer('critic',h,1)
  const query=attention&&layer('query'),kv=attention&&layer('kv',DIM,2*h),mix=attention&&layer('mix')
  const nl=arr(h),res=arr(h),hidden=arr(h),read=arr(h),scores=arr(OBJECTS*2)
  const values=arr(OBJECTS*h),d=h/2,factor=1/Math.sqrt(d)
  const a=arr(h*3),b=arr(h*3)
  if(recurrent)for(const key of ['ih','hh']){
    if(state['gru.weight_'+key+'_l0']?.length!==3*h*h||state['gru.bias_'+key+'_l0']?.length!==3*h)throw RangeError('Invalid GRU weights')
  }
  return x=>{
    const encoded=squash(stem(x))
    res.set(encoded)
    if(attention){
      const q=query(encoded)
      let count=0
      for(let k=0;k<OBJECTS;k++){
        const off=FEATURES+k*DIM
        if(!x[off])continue
        const obj=kv(x.subarray(off,off+DIM))
        for(let head=0;head<2;head++){
          let s=0
          for(let i=head*d;i<(head+1)*d;i++){
            s+=q[i]*obj[i]
            values[count*h+i]=obj[h+i]
          }
          scores[2*count+head]=s*factor
        }
        count++
      }
      // A null key/value always participates, including on empty frames.
      nl.fill(0)
      for(let head=0;head<2;head++){
        let max=0
        for(let j=0;j<count;j++)max=Math.max(max,scores[2*j+head])
        let sum=Math.exp(-max)
        for(let j=0;j<count;j++){
          const weight=Math.exp(scores[2*j+head]-max)
          sum+=weight
          for(let i=head*d;i<(head+1)*d;i++)nl[i]+=weight*values[j*h+i]
        }
        for(let i=head*d;i<(head+1)*d;i++)nl[i]/=sum
      }
      const y=mix(nl)
      for(let i=0;i<h;i++)res[i]+=y[i]
    }
    const delta=squash(ff(res))
    for(let i=0;i<h;i++)read[i]=res[i]+delta[i]
    if(recurrent){
      dense(state['gru.weight_ih_l0'],read,state['gru.bias_ih_l0'],a)
      dense(state['gru.weight_hh_l0'],hidden,state['gru.bias_hh_l0'],b)
      for(let i=0;i<h;i++){
        const r=sigmoid(a[i]+b[i]),z=sigmoid(a[h+i]+b[h+i])
        hidden[i]=(1-z)*tanh(a[2*h+i]+r*b[2*h+i])+z*hidden[i]
      }
      if(depth){
        // Optional learned depth readout. Distinct from attention over objects.
        const sources=[encoded,res,delta,hidden],q=state.depth_query
        const weights=sources.map(s=>{
          let v=0,n=0
          for(let i=0;i<h;i++){v+=s[i]*q[i];n+=s[i]*s[i]}
          return Math.exp(v/Math.sqrt(n/h+1e-5))
        })
        const sum=weights.reduce((x,y)=>x+y)
        for(let i=0;i<h;i++)read[i]=4*(weights[0]*encoded[i]+weights[1]*res[i]+weights[2]*delta[i]+weights[3]*hidden[i])/sum
      }else for(let i=0;i<h;i++)read[i]+=hidden[i]
    }
    return {logits:policy(read),value:critic(read)[0],hidden}
  }
}
export function sample(logits,random){
  let code=0
  for(let i=1;i<logits.length;i++)if(logits[i]>logits[code])code=i
  if(!random)return {code}
  const m=logits[code]
  let sum=0
  for(const v of logits)sum+=Math.exp(v-m)
  let r=random()*sum
  for(let i=0;i<logits.length;i++)if((r-=Math.exp(logits[i]-m))<=0){code=i;break}
  return {code,logp:logits[code]-m-Math.log(sum)}
}
