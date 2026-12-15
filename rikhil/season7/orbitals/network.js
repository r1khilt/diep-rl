import {bins,clip,signs as baseSigns} from '../intercept/network.js'
export const width=56
export const signs=[...baseSigns,...Array.from({length:20},(_,i)=>i%2?-1:1)]
export const reflect=x=>x.map((v,i)=>v*signs[i])
export const treatment=(geo,angle)=>clip((Math.sin(angle)-Math.sin(geo.base))*geo.r/64)
export function compile(model){
  const {layers,temperature}=model
  if(!Array.isArray(layers)||layers.length!==3||!(temperature>0&&temperature<5))throw Error('Invalid Orbitals network')
  let size=width
  const hidden=layers.map(({b,w})=>{
    if(!Array.isArray(b)||!b.length||b.length>128||!b.every(Number.isFinite)||
       !Array.isArray(w)||w.length!==size*b.length||!w.every(Number.isFinite))
      throw Error('Invalid Orbitals layer')
    size=b.length
    return {b:Float64Array.from(b),w:Float64Array.from(w),out:new Float64Array(size)}
  })
  if(size!==bins*3)throw Error('Invalid Orbitals heads')
  const input=new Float64Array(width)
  function branch(x,mirror){
    for(let j=0;j<width;j++)input[j]=x[j]*(mirror?signs[j]:1)/60
    let v=input
    for(const [k,{w,b,out}] of hidden.entries()){
      let at=0
      for(let i=0;i<out.length;i++){
        let y=b[i]
        for(let j=0;j<v.length;j++)y+=w[at++]*v[j]
        out[i]=k<2?Math.tanh(y):y
      }
      v=out
    }
    return v
  }
  return (x,prior)=>{
    if(x.length!==width||prior.length!==bins)throw Error('Invalid Orbitals context')
    const left=branch(x,false).slice(),right=branch(x,true)
    for(let k=0;k<3;k++)for(let j=0;j<bins;j++){
      const i=k*bins+j,r=(k+1)*bins-1-j
      const residual=.5*(left[i]+(k===1?-1:1)*right[r])
      left[i]=k===0?Math.log(Math.max(1e-8,prior[j]))+residual:.6*Math.tanh(residual)
    }
    return value=>{
      const p=new Float64Array(bins),a=clip(value)
      let peak=-Infinity,total=0
      for(let i=0;i<bins;i++){
        p[i]=(left[i]+a*left[bins+i]+a*a*left[2*bins+i])/temperature
        peak=Math.max(peak,p[i])
      }
      for(let i=0;i<bins;i++)total+=p[i]=Math.exp(p[i]-peak)
      for(let i=0;i<bins;i++)p[i]/=total
      return p
    }
  }
}
