// Small-window inference with no dependencies on the collector or trainer.
import {body,columns,size,options} from './decision.js'
import {token,capacity} from '../kepler/vision.js'
export const modes=['flat','memory','attention','both','actor','distribution']
export const hidden=32,dim=12
const n=options.length
const vec=k=>new Float64Array(k)
const sigmoid=x=>1/(1+Math.exp(-x))

export function compile(kind,state){
  if(!modes.includes(kind)||!state||Array.isArray(state))throw Error('Unknown Lyra network')
  const known=new Set()
  function tensor(k,length){
    const data=state[k]
    if(!Array.isArray(data)||data.length!==length||!data.every(Number.isFinite))throw Error('Invalid Lyra tensor '+k)
    known.add(k)
    return Float64Array.from(data)
  }
  function layer(name,inputs,outputs,activation=false,gate=''){
    const key=k=>name+'.'+k+gate
    const weights=tensor(key('weight'),inputs*outputs)
    const bias=name==='inject'?vec(outputs):tensor(key('bias'),outputs)
    const value=vec(outputs)
    return (x,offset=0,y=value)=>{
      for(let i=0,j=0;i<outputs;i++){
        let s=bias[i]
        for(let k=0;k<inputs;k++)s+=weights[j++]*x[k+offset]
        y[i]=activation?Math.tanh(s):s
      }
      return y
    }
  }
  const pose=layer('body',body,hidden,true),query=layer('query',hidden,dim)
  const point=layer('point',token,dim,true),inject=layer('inject',dim,hidden)
  const input=layer('cell',hidden,hidden*3,false,'_ih_l0')
  const recurrent=layer('cell',hidden,hidden*3,false,'_hh_l0')
  const read=layer('read',hidden,hidden,true),head=layer('head',hidden,n*3)
  if(Object.keys(state).some(k=>!known.has(k)))throw Error('Unexpected Lyra tensor')
  const attending=!['flat','memory'].includes(kind),remembering=!['flat','attention'].includes(kind)
  const memory=vec(hidden),keys=Array.from({length:capacity},()=>vec(dim)),scores=vec(capacity)
  const total=vec(dim),x=vec(columns)
  return rows=>{
    if(!rows?.length||rows.length>size)throw Error('Invalid Lyra window')
    memory.fill(0)
    let h
    for(const v of rows){
      if(!(v instanceof Int8Array)||v.length!==columns)throw Error('Invalid Lyra input')
      for(let i=0;i<columns;i++)x[i]=v[i]/60
      h=pose(x)
      if(attending){
        const q=query(h)
        let mx=-Infinity,count=0
        for(let j=0;j<capacity;j++){
          const k=body+j*token
          if(!x[k])continue
          const z=point(x,k,keys[count])
          let s=0
          for(let i=0;i<dim;i++)s+=q[i]*z[i]
          mx=Math.max(mx,scores[count++]=s/Math.sqrt(dim))
        }
        if(count){
          let mass=0
          total.fill(0)
          for(let j=0;j<count;j++){
            const w=Math.exp(scores[j]-mx)
            mass+=w
            for(let i=0;i<dim;i++)total[i]+=keys[j][i]*w
          }
          for(let i=0;i<dim;i++)total[i]/=mass
          const delta=inject(total)
          for(let i=0;i<hidden;i++)h[i]+=delta[i]
        }
      }
      if(remembering){
        const a=input(h),b=recurrent(memory)
        for(let i=0;i<hidden;i++){
          const r=sigmoid(a[i]+b[i]),z=sigmoid(a[i+hidden]+b[i+hidden])
          const next=Math.tanh(a[i+2*hidden]+r*b[i+2*hidden])
          memory[i]=z*memory[i]+(1-z)*next
          h[i]+=memory[i]
        }
      }
    }
    const raw=head(read(h)),out=vec(n)
    let mean=0
    for(let j=0;j<n;j++){
      const i=j*3
      if(kind==='distribution'){
        const m=Math.max(raw[i],raw[i+1],raw[i+2])
        const l=Math.exp(raw[i]-m),d=Math.exp(raw[i+1]-m),w=Math.exp(raw[i+2]-m)
        out[j]=(w+.5*d)/(l+d+w)
      }else{
        out[j]=raw[i]
        mean+=out[j]/n
      }
    }
    for(let j=0;j<n;j++)out[j]-=mean
    return out
  }
}
export function player({kind,nets,margin=0,risk=0}){
  if(!Array.isArray(nets)||nets.length!==3||![margin,risk].every(x=>Number.isFinite(x)&&x>=0&&x<=2))
    throw Error('Invalid Lyra decision rule')
  const ensemble=nets.map(w=>compile(kind,w))
  return (rows,_,t,prev)=>{
    const scores=ensemble.map(step=>step(rows))
    let high=-Infinity,best=0
    for(let j=0;j<n;j++){
      const mean=scores.reduce((a,v)=>a+v[j],0)/scores.length
      const sd=Math.sqrt(scores.reduce((a,v)=>a+(v[j]-mean)**2,0)/scores.length)
      const score=mean-risk*sd-(j===prev?0:margin)
      if(score>high){best=j;high=score}
    }
    return best
  }
}
