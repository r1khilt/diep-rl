import {width,horizons,history,projected} from './motion.js'

// Shape and finiteness checks happen once, outside the frame loop.
function dense({w,b},input,output,last=false){
  if(!Array.isArray(b)||!Array.isArray(w)||b.length!==output||w.length!==input*output||
    !b.every(Number.isFinite)||!w.every(Number.isFinite))throw Error('Invalid Monsoon parameters')
  const y=new Float64Array(output),m=Float64Array.from(w)
  return x=>{
    for(let i=0,offset=0;i<output;i++){
      let r=b[i]
      for(let j=0;j<input;j++)r+=x[j]*m[offset++]
      y[i]=last?r:Math.tanh(r)
    }
    return y
  }
}
export function compile({mode,models}){
  if(!['short','long'].includes(mode)||!Array.isArray(models)||models.length!==2)
    throw Error('Expected two trained Monsoon networks')
  const n=2*horizons.length
  const layers=models.map(weights=>{
    if(weights.length!==3)throw Error('Invalid Monsoon layers')
    const a=dense(weights[0],width,48),b=dense(weights[1],48,48),c=dense(weights[2],48,n,true)
    return x=>c(b(a(x)))
  })
  return features=>{
    if(features.length!==width||!features.every(Number.isFinite))throw Error('Invalid motion inputs')
    const x=mode==='short'?features.slice().fill(0,13):features
    const y=new Float64Array(n)
    for(const f of layers){
      const out=f(x)
      for(let i=0;i<y.length;i++)y[i]+=out[i]/layers.length
    }
    return y
  }
}
export function vector(q,pred,h){
  // Convert average velocity into displacement after linear interpolation.
  const t=Math.max(0,Math.min(h,horizons.at(-1)))
  let i=1
  while(i<horizons.length-1&&t>horizons[i])i++
  const r=Math.max(0,(t-horizons[i-1])/(horizons[i]-horizons[i-1]))
  const velocity=j=>8*t*(pred[2*i+j-2]*(1-r)+pred[2*i+j]*r)
  const along=velocity(0),across=velocity(1)
  return {x:q.a+along*q.nx-across*q.ny,y:q.b+across*q.nx+along*q.ny}
}
export function forecast(params,side){
  const {from=3,choice='drift',blend=1,shift=false}=params
  if(!['drift','exact'].includes(choice)||!Number.isInteger(from)||from<3||from>11||
     !Number.isFinite(blend)||blend<0||blend>1||typeof shift!=='boolean')
    throw Error('Invalid Monsoon configuration')
  const predict=blend?compile(params):null,track=history(side)
  let q,estimate
  return {
    observe(f){q=track(projected(f));estimate=undefined},
    proposal(offset){
      if(offset<from)return
      return {exact:choice==='exact',shift,project:blend&&q&&q.X[12]?((h,base)=>{
        estimate??=predict(q.X)
        const guess=vector(q,estimate,h)
        return {x:base.x+blend*(guess.x-base.x),y:base.y+blend*(guess.y-base.y)}
      }):null}
    }
  }
}
