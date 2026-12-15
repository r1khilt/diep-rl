import {clip} from '../intercept/network.js'

export const width=22
export function compile(model){
  if(!Array.isArray(model?.members)||!model.members.length||model.members.length>32||
    ![model.margin,model.penalty].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid Cascade model')
  const branches=model.members.map(layers=>{
    if(layers.length!==3)throw Error('Invalid Cascade depth')
    let n=width
    const hidden=layers.map(({w,b})=>{
      if(!Array.isArray(b)||!b.length||b.length>64||!b.every(Number.isFinite)||
        !Array.isArray(w)||w.length!==n*b.length||!w.every(Number.isFinite))throw Error('Invalid Cascade layer')
      n=b.length
      return {w:Float64Array.from(w),b:Float64Array.from(b),out:new Float64Array(n)}
    })
    if(n!==4)throw Error('Invalid Cascade output')
    return x=>{
      let a=x
      for(let k=0;k<hidden.length;k++){
        const {w,b,out}=hidden[k]
        let j=0
        for(let i=0;i<out.length;i++){
          let y=b[i]
          for(const v of a)y+=v*w[j++]
          out[i]=k===2?y:Math.tanh(y)
        }
        a=out
      }
      return a
    }
  })
  return x=>{
    if(x.length!==width||!x.every(Number.isFinite))throw Error('Invalid Cascade context')
    const mean=[0,0,0,0],sq=[0,0,0,0]
    const n=branches.length
    for(const fn of branches){
      const p=fn(x)
      for(let i=0;i<4;i++){
        const v=clip(p[i],4)
        mean[i]+=v/n
        sq[i]+=v*v/n
      }
    }
    const sd=mean.map((v,i)=>Math.sqrt(Math.max(0,sq[i]-v*v)))
    const utility=[model.margin,...[0,1].map(i=>mean[i]-model.penalty*sd[i])]
    return {mean,sd,id:utility.indexOf(Math.max(...utility))}
  }
}
