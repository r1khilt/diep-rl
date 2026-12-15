import {dim,width,token,capacity,horizons} from './vision.js'

const hidden=32,keySize=16,nout=3*horizons.length
export const modes=['flat','pool','attention','memory','both']
const vec=n=>new Float64Array(n)
const sigmoid=x=>1/(1+Math.exp(-x))
const coast=horizons.map(h=>9*(1-.9**h)/h)

// All matrices follow PyTorch row-major layout. Each compiled instance owns
// a single recurrent state and reuses its buffers for every decision.
export function compile(mode,state){
  if(!modes.includes(mode)||!state||typeof state!=='object')throw Error('Unknown Kepler model')
  const seen=new Set()
  function weight(name,size){
    const w=state[name]
    if(!Array.isArray(w)||w.length!==size||!w.every(Number.isFinite))throw Error('Invalid Kepler weight '+name)
    seen.add(name)
    return Float64Array.from(w)
  }
  function dense(name,n,m,fn,kind){
    const key=k=>kind?'memory.'+k+'_'+kind+'_l0':name+'.'+k
    const W=weight(key('weight'),m*n),b=name==='inject'?vec(m):weight(key('bias'),m),y=vec(m)
    return (x,offset=0,out=y)=>{
      for(let i=0,z=0;i<m;i++){
        let v=b[i]
        for(let j=0;j<n;j++)v+=W[z++]*x[offset+j]
        out[i]=fn?fn(v):v
      }
      return out
    }
  }
  const body=dense('body',dim,hidden,Math.tanh)
  const point=dense('point',token,keySize,Math.tanh),query=dense('query',hidden,keySize)
  const inject=dense('inject',keySize,hidden)
  const ih=dense('memory',hidden,hidden*3,null,'ih'),hh=dense('memory',hidden,hidden*3,null,'hh')
  const read=dense('read',hidden,hidden,Math.tanh),emit=dense('out',hidden,nout)
  if(Object.keys(state).some(k=>!seen.has(k)))throw Error('Unexpected Kepler weight')
  const memory=vec(hidden),keys=Array.from({length:capacity},()=>vec(keySize)),pool=vec(keySize),logits=vec(capacity)
  const usesObjects=['pool','attention','both'].includes(mode),usesMemory=['memory','both'].includes(mode)
  function update(x,reset=false){
    if(x.length!==width||!x.every(Number.isFinite))throw Error('Invalid Kepler frame')
    if(reset)memory.fill(0)
    const h=body(x)
    if(usesObjects){
      pool.fill(0)
      const q=query(h)
      let mx=-Infinity,n=0
      for(let i=0;i<capacity;i++){
        const k=dim+i*token
        if(!x[k])continue
        const v=point(x,k,keys[n])
        let score=0
        if(mode!=='pool')for(let j=0;j<keySize;j++)score+=v[j]*q[j]
        mx=Math.max(mx,logits[n++]=score/4)
      }
      if(n){
        let mass=0
        for(let i=0;i<n;i++)mass+=logits[i]=Math.exp(logits[i]-mx)
        for(let i=0;i<n;i++){
          const u=logits[i]/mass,v=keys[i]
          for(let j=0;j<keySize;j++)pool[j]+=v[j]*u
        }
        const context=inject(pool)
        for(let j=0;j<hidden;j++)h[j]+=context[j]
      }
    }
    if(usesMemory){
      const v=ih(h),w=hh(memory)
      for(let i=0;i<hidden;i++){
        const r=sigmoid(v[i]+w[i]),z=sigmoid(v[i+hidden]+w[i+hidden])
        const next=Math.tanh(v[i+2*hidden]+r*w[i+2*hidden])
        memory[i]=z*memory[i]+(1-z)*next
        h[i]+=memory[i]
      }
    }
    const out=emit(read(h))
    for(let i=0,k=0;i<horizons.length;i++,k+=3){
      out[k]+=x[16]*coast[i]
      out[k+1]+=x[17]*coast[i]
      out[k+2]=Math.log1p(Math.exp(out[k+2]))+.004
    }
    return out
  }
  return update
}
