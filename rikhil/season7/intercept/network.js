// A symmetric distribution over signed transverse residuals in units of a
// horizon-dependent displacement. The reflected history shares all weights.
export const width=36,bins=17,mid=8
export const signs=[1,1,1,1, 1,-1,1,-1, 1,-1,1,-1, 1,-1,1,-1,
  1,-1,1,-1, 1,-1,1,-1, 1,-1,1,-1, 1,-1,1,-1, 1,-1,1,-1]
export const clip=(x,m=1)=>Math.min(m,Math.max(-m,x))
export const reflect=x=>x.map((v,i)=>signs[i]*v)
export const quantize=x=>Math.round(clip(x,2)*60)
export function compile(net){
  if(!net||!Number.isFinite(net.temperature)||net.temperature<=0||
     !Array.isArray(net.layers)||net.layers.length!==3)throw Error('Invalid Intercept net')
  let n=width
  const layers=net.layers.map(({w,b})=>{
    if(!Array.isArray(w)||!Array.isArray(b)||!b.length||b.length>256||
       w.length!==n*b.length||!w.every(Number.isFinite)||!b.every(Number.isFinite))
      throw Error('Invalid Intercept layer')
    n=b.length
    return {w:Float64Array.from(w),b:Float64Array.from(b),y:new Float64Array(n)}
  })
  if(n!==bins)throw Error('Invalid Intercept output')
  const input=new Float64Array(width)
  function branch(x,flip){
    for(let i=0;i<width;i++)input[i]=x[i]*(flip?signs[i]:1)/60
    let a=input
    for(let k=0;k<layers.length;k++){
      const {w,b,y}=layers[k]
      let p=0
      for(let i=0;i<y.length;i++){
        let v=b[i]
        for(let j=0;j<a.length;j++)v+=a[j]*w[p++]
        y[i]=k<2?Math.tanh(v):v
      }
      a=y
    }
    return a
  }
  return x=>{
    if(x.length!==width)throw Error('Invalid Intercept observation')
    const p=branch(x,false).slice(),q=branch(x,true)
    let max=-Infinity,sum=0
    for(let i=0;i<bins;i++){
      p[i]=(p[i]+q[bins-1-i])/(2*net.temperature)
      max=Math.max(max,p[i])
    }
    for(let i=0;i<bins;i++)sum+=p[i]=Math.exp(p[i]-max)
    for(let i=0;i<bins;i++)p[i]/=sum
    return p
  }
}
