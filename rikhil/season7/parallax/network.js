// The encoder is shared across candidate actions. One decision evaluates
// five predictions for this fan and five continuations for each prediction.
const width=32,n=5,out=width+3
const soft=v=>Math.log1p(Math.exp(-Math.abs(v)))+Math.max(v,0)
export function dynamics({hidden:h,weights,gamma}){
  if(!Number.isInteger(h)||h<4||h>256||!(gamma>0&&gamma<1))throw Error('Invalid dynamics')
  function weight(k,m){
    const a=Float32Array.from(weights[k])
    if(a.length!==m||!a.every(Number.isFinite))throw Error('Invalid tensor '+k)
    return a
  }
  const w=weight('encode.weight',h*width),b=weight('encode.bias',h)
  const mix=weight('mix.weight',h*h),bias=weight('mix.bias',h)
  const emb=weight('action.weight',n*h),decode=weight('decode.weight',h*out),c=weight('decode.bias',out)
  const x=new Float32Array(h),context=new Float32Array(h),z=new Float32Array(h)
  return input=>{
    for(let i=0,k=0;i<h;i++){
      let v=b[i]
      for(let j=0;j<width;j++)v+=input[j]*w[k++]
      x[i]=Math.tanh(v)
    }
    for(let i=0,k=0;i<h;i++){
      let v=bias[i]
      for(let j=0;j<h;j++)v+=x[j]*mix[k++]
      context[i]=v
    }
    const rows=[]
    for(let a=0;a<n;a++){
      for(let j=0;j<h;j++)z[j]=Math.tanh(context[j]+emb[a*h+j])+x[j]
      const y=new Float32Array(out)
      for(let i=0,k=0;i<out;i++){
        let v=c[i]
        for(let j=0;j<h;j++)v+=decode[k++]*z[j]
        y[i]=i<width?input[i]+v:i<width+2?soft(v):v
      }
      rows.push(y)
    }
    return rows
  }
}
export function values(step,x,gamma,depth,cost){
  const reward=(row,a)=>row[width+1]-row[width]-(a?cost:0)
  const leaf=(row,a)=>reward(row,a)+gamma*row[width+2]
  return step(x).map((r,i)=>{
    if(depth===1)return leaf(r,i)
    const futures=step(r.subarray(0,width)).map(leaf)
    return reward(r,i)+gamma*(r[0]>.5?Math.max(...futures):futures[0])
  })
}
export function planner(network,depth=2,cost=.008){
  if(![1,2].includes(depth)||!(cost>=0&&Number.isFinite(cost)))throw Error('Invalid planning settings')
  const step=dynamics(network)
  return x=>{
    const q=values(step,Float32Array.from(x,v=>v/63),network.gamma,depth,cost)
    return q.indexOf(Math.max(...q))
  }
}
