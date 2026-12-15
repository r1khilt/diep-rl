// Inference on the delivered prefix only. Missing keys are masked in torch,
// so dropping the left padding and retaining its position offset is exact.
const d=24, heads=3, size=d/heads, width=7, layers=4, frames=8
export const readings=['skip','uniform','depth']
const valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
function weights(rows,n,m,key){
  if(!Array.isArray(rows)||rows.length!==m||!rows.every(row=>valid(row,n)))
    throw Error('Invalid Halyard matrix '+key)
  return new Float64Array(rows.flat())
}
function dense(net,key,n,m,bias=true){
  const w=weights(net[key+'.weight'],n,m,key)
  const b=net[key+'.bias']
  if(bias&&!valid(b,m))throw Error('Invalid Halyard bias '+key)
  return x=>{
    const out=new Float64Array(m)
    for(let i=0,k=0;i<m;i++){
      let sum=bias?b[i]:0
      for(let j=0;j<n;j++)sum+=w[k++]*x[j]
      out[i]=sum
    }
    return out
  }
}
function normalize(x){
  let length=0
  for(let i=0;i<d;i++)length+=x[i]**2
  const scale=1/Math.sqrt(length/d+1e-5), z=new Float64Array(d)
  for(let i=0;i<d;i++)z[i]=x[i]*scale
  return z
}
function softmax(a){
  const max=Math.max(...a)
  let sum=0
  for(let i=0;i<a.length;i++)sum+=a[i]=Math.exp(a[i]-max)
  for(let i=0;i<a.length;i++)a[i]/=sum
  return a
}
function pool(v,w){
  const z=new Float64Array(d)
  for(let i=0;i<v.length;i++)for(let j=0;j<d;j++)z[j]+=w[i]*v[i][j]
  return z
}
function dot(a,b){
  let s=0
  for(let j=0;j<d;j++)s+=a[j]*b[j]
  return s
}
function temporal(q,all){
  const z=new Float64Array(d)
  for(let h=0;h<d;h+=size){
    const logits=new Float64Array(all.length)
    for(let i=0;i<all.length;i++){
      let s=0
      for(let k=h;k<h+size;k++)s+=q[k]*all[i][d+k]
      logits[i]=s/Math.sqrt(size)
    }
    const w=softmax(logits)
    for(let i=0;i<all.length;i++)
      for(let k=h;k<h+size;k++)z[k]+=w[i]*all[i][d*2+k]
  }
  return z
}
const decode=x=>x.map(v=>v/60)
function expert(net,rule){
  const pos=weights(net.position,d,frames,'position')
  if(rule==='depth')weights(net.keys,d,2*layers,'keys')
  const state=dense(net,'state',18,d),query=dense(net,'query',18,d)
  const token=dense(net,'token',10,d),mix=dense(net,'mix',d,d,false)
  const blocks=Array.from({length:layers},(_,i)=>{
    const layer=(suffix,n,m)=>dense(net,'blocks.'+i+'.'+suffix,n,m)
    return {qkv:layer('qkv',d,3*d),proj:layer('proj',d,d),
      up:layer('up',d,2*d),down:layer('down',2*d,d)}
  })
  const out=dense(net,'out',d,width)
  function encode([vec,objects],position){
    const x=decode(vec),a=state(x)
    if(objects.length){
      const q=query(x),v=objects.map(t=>token(decode(t)).map(Math.tanh))
      const z=mix(pool(v,softmax(v.map(t=>dot(q,t)/Math.sqrt(d)))))
      for(let i=0;i<d;i++)a[i]+=z[i]
    }
    for(let i=0;i<d;i++)a[i]=Math.tanh(a[i])+pos[position*d+i]
    return a
  }
  return history=>{
    let z=history.map((f,i)=>encode(f,frames-history.length+i))
    const stacks=rule==='skip'?null:z.map(v=>[v])
    const keys=rule==='depth'?z.map(v=>[normalize(v)]):null
    function residual(value,i){
      if(!stacks){
        for(let j=0;j<z.length;j++)for(let k=0;k<d;k++)z[j][k]+=value[j][k]
        return
      }
      z=value.map((v,j)=>{
        const stack=stacks[j]
        stack.push(v)
        if(!keys)return pool(stack,new Float64Array(stack.length).fill(1/stack.length))
        keys[j].push(normalize(v))
        return pool(stack,softmax(keys[j].map(t=>dot(net.keys[i],t))))
      })
    }
    for(const [i,{qkv,proj,up,down}] of blocks.entries()){
      const q=z.map(t=>qkv(normalize(t)))
      residual(q.map(t=>proj(temporal(t,q))),2*i)
      residual(z.map(t=>down(up(normalize(t)).map(x=>x/(1+Math.exp(-x))))),2*i+1)
    }
    const score=out(normalize(z.at(-1)))
    const mean=score.reduce((s,v)=>s+v,0)/width
    return score.map(x=>x-mean)
  }
}
export function compileHalyard({reading,nets}){
  if(!readings.includes(reading)||!Array.isArray(nets)||!nets.length||nets.length>8)
    throw Error('Invalid Halyard ensemble')
  const compute=nets.map(w=>expert(w,reading))
  return history=>{
    if(!Array.isArray(history)||history.length<1||history.length>frames)
      throw Error('Invalid Halyard history')
    for(const [v,tokens] of history){
      if(!valid(v,18)||!Array.isArray(tokens)||tokens.length>10||!tokens.every(t=>valid(t,10)))
        throw Error('Invalid Halyard observation')
    }
    const values=new Array(width).fill(0)
    for(const f of compute){
      const q=f(history)
      for(let i=0;i<width;i++)values[i]+=q[i]/compute.length
    }
    return values
  }
}
