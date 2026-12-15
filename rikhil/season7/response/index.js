import {createContact,names,width} from '../contact/index.js'

const clip=x=>Math.max(-1,Math.min(1,x))
export function features(x,basis){
  const v=new Float64Array(width+basis.length)
  v.set(x)
  for(let i=0;i<basis.length;i++){
    const [a,b,c,u,w,z,bias]=basis[i]
    v[width+i]=.7*Math.tanh(u*x[a]+w*x[b]+z*x[c]+bias)
  }
  return v
}
export function validate(m){
  if(!Array.isArray(m?.members)||m.members.length<2||m.members.length>64||
    ![m.margin,m.risk].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid Response ensemble')
  for(const {basis,arms} of m.members){
    if(!Array.isArray(basis)||basis.length>128||!basis.every(row=>row.length===7&&
      row.slice(0,3).every(k=>Number.isInteger(k)&&k>0&&k<width)&&row.every(Number.isFinite))||
      !Array.isArray(arms)||arms.length!==names.length-1||
      !arms.every(w=>w.length===width+basis.length&&w.every(Number.isFinite)))throw Error('Invalid Response member')
  }
  return m
}
export function predict(m,x){
  if(x.length!==width||!x.every(Number.isFinite))throw Error('Invalid Response context')
  const n=names.length,k=m.members.length,mean=Array(n).fill(0),sq=Array(n).fill(0)
  for(const {basis,arms} of m.members){
    const v=features(x,basis)
    for(let i=1;i<n;i++){
      let y=0
      const w=arms[i-1]
      for(let j=0;j<v.length;j++)y+=w[j]*v[j]
      const bounded=clip(y)
      mean[i]+=bounded/k
      sq[i]+=bounded*bounded
    }
  }
  return {mean,sd:mean.map((q,i)=>Math.sqrt(Math.max(0,(sq[i]-k*q*q)/(k-1))))}
}
export function choose({mean,sd},{risk,margin}){
  let code=0,best=margin
  for(let i=1;i<names.length;i++){
    const score=mean[i]-risk*sd[i]
    if(score>best){code=i;best=score}
  }
  return code
}

// The legacy Contact selector is unmodified. First ask a no-op copy to emit
// its camera context, then set the paired executor's option on the same tick.
// Both see the identical cached Intercept command. They do not step the game.
export function createResponse(weights,side,base){
  const {response:p,...pilot}=weights
  const model=validate(p.model)
  const probeParams={start:p.start,code:0,collect:true}
  const execParams={...probeParams}
  let command,action,last,chosen
  const current=()=>command
  const probe=createContact({...pilot,contact:probeParams},side,current)
  const execute=createContact({...pilot,contact:execParams},side,current)
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return action
    last=f.tick
    command=base(f)
    if(chosen===undefined){
      probe(f)
      const q=probe.sample()
      if(q.x){
        chosen=choose(predict(model,q.x),model)
        execParams.code=chosen
      }
    }
    action=execute(f)
    if(chosen!==undefined&&execute.sample().code!==chosen)throw Error('Mismatched Contact executor')
    return action
  }
  if(p.collect)act.sample=execute.sample
  return act
}
