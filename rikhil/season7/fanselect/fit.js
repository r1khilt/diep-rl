import {read} from '../../season6/common.js'
import {names,readout} from './index.js'
import {actor} from './arena.js'
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const clip=(v,d)=>Math.max(-d,Math.min(d,v))
const round=v=>+v.toFixed(7)

// Multi-response ridge regression on the return of each legal option,
// centered within each fork. This removes differences in state difficulty.
export function fit(rows,lambda=70){
  const n=rows.length,d=rows[0]?.x?.length,k=names.length
  if(!d||n<2||!Number.isFinite(lambda)||lambda<=0)throw Error('Invalid fit')
  if(!rows.every(r=>r.x.length===d&&r.x.every(Number.isFinite)&&r.branches.length===k&&r.branches.every(b=>Number.isFinite(b[0]))))
    throw Error('Incomplete labels')
  return ridge(rows,lambda,r=>{
    const y=r.branches.map(b=>b[0]),avg=mean(y)
    return y.map(v=>v-avg)
  })
}
export function ridge(rows,lambda,labels){
  const d=rows[0].x.length,k=labels(rows[0]).length
  const mu=rows[0].x.map((_,j)=>mean(rows.map(r=>r.x[j])))
  const scale=mu.map((m,j)=>Math.max(.08,Math.sqrt(mean(rows.map(r=>(r.x[j]-m)**2)))))
  const a=Array.from({length:d+1},()=>new Float64Array(d+1+k))
  for(const row of rows){
    const x=[1,...row.x.map((v,i)=>clip((v-mu[i])/scale[i],3))]
    const y=labels(row)
    for(let i=0;i<=d;i++){
      for(let j=0;j<=d;j++)a[i][j]+=x[i]*x[j]
      for(let j=0;j<k;j++)a[i][d+1+j]+=x[i]*y[j]
    }
  }
  for(let i=1;i<=d;i++)a[i][i]+=lambda
  for(let i=0;i<=d;i++){
    const pivot=a[i][i]
    for(let j=i;j<a[i].length;j++)a[i][j]/=pivot
    for(let k=0;k<=d;k++)if(k!==i){
      const delta=a[k][i]
      for(let j=i;j<a[k].length;j++)a[k][j]-=delta*a[i][j]
    }
  }
  const weights=Array.from({length:k},(_,j)=>a.map(r=>round(r[d+1+j])))
  return {mu:mu.map(round),scale:scale.map(round),weights}
}
export function stats(rows,model){
  const actions=names.map(()=>0)
  const initial=rows.map(r=>r.branches[0][0])
  const chosen=rows.map(r=>{
    const choice=readout(model,r.x)
    actions[choice]++
    return r.branches[choice][0]
  })
  const constant=names.map((_,j)=>mean(rows.map(r=>r.branches[j][0])))
  const best=rows.map(r=>Math.max(...r.branches.map(b=>b[0])))
  const nontrivial=rows.filter(r=>r.branches.some(b=>Math.abs(b[0]-r.branches[0][0])>.01)).length
  return {n:rows.length,nontrivial,constant,baseline:mean(initial),learned:mean(chosen),
    gain:mean(chosen)-mean(initial),upper:mean(best),actions}
}
export function train(input){
  const rows=input.rows.filter(r=>r.x)
  const fold=r=>(r.seed-input.seed)%5===0
  const solid=rows.filter(r=>!fold(r)),dev=rows.filter(fold)
  const trials=[10,40,160,640].map(lambda=>{
    const model=fit(solid,lambda)
    return {lambda,fit:stats(solid,model),dev:stats(dev,model)}
  }).sort((a,b)=>b.dev.learned-a.dev.learned||b.lambda-a.lambda)
  const model=fit(rows,trials[0].lambda)
  return {trials,train:stats(rows,model),player:actor({model})}
}
if(import.meta.main){
  const input=read(process.argv[2]??'runs/s7/fanselect-collect.json')
  const {trials,train:stats,player}=train(input)
  if(process.argv[3]==='model')console.log(JSON.stringify(player))
  else console.log(JSON.stringify({seed:input.seed,n:input.n,duration:input.duration,usage:input.usage,
    trials,stats,records:input.rows.map(({x,...r})=>r)}))
}
