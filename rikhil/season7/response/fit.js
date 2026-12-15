import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {audit,fit as oldFit,reward} from '../contact/fit.js'
import {width,names,select as ridgeChoice} from '../contact/index.js'
import {features,predict,choose,validate} from './index.js'

export const defaults={seed:1240100000,members:20,hidden:24,penalty:14,risk:.75,margin:.01}
export const fold=(c,s)=>Math.floor((s-c.seed)/16)%5
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length

export function basis(random,hidden){
  const column=()=>1+Math.floor(random()*(width-1))
  const slope=()=>(random()<.5?-1:1)*(.65+1.1*random())
  return Array.from({length:hidden},()=>[column(),column(),column(),slope(),slope(),slope(),2.8*random()-1.4])
}

// One nonnegative bootstrap weight per start, shared by its two seats.
export function sampleWeights(rows,random){
  const ids=Array.from(new Set(rows.map(q=>q.seed)))
  const counts=new Map(ids.map(k=>[k,0]))
  for(let i=0;i<ids.length;i++){
    const s=ids[Math.floor(random()*ids.length)]
    counts.set(s,counts.get(s)+1)
  }
  return counts
}
export function solve(a,b){
  const n=b.length
  for(let i=0;i<n;i++){
    for(let j=0;j<=i;j++){
      let v=a[i][j]
      for(let k=0;k<j;k++)v-=a[i][k]*a[j][k]
      if(i===j){
        if(!(v>0))throw Error('Singular system')
        a[i][i]=Math.sqrt(v)
      }else a[i][j]=v/a[j][j]
    }
    for(let j=0;j<i;j++)b[i]-=a[i][j]*b[j]
    b[i]/=a[i][i]
  }
  for(let i=n-1;i>=0;i--){
    for(let j=i+1;j<n;j++)b[i]-=a[j][i]*b[j]
    b[i]/=a[i][i]
  }
  return Array.from(b)
}
function member(rows,r,opts){
  const projection=basis(r,opts.hidden),weights=sampleWeights(rows,r)
  const n=width+projection.length
  const arms=names.slice(1).map(()=>{
    const b=new Float64Array(n)
    const a=Array.from({length:n},(_,j)=>{
      const x=new Float64Array(n)
      x[j]=opts.penalty*(j===0?.35:j<width?1:1.5)
      return x
    })
    return {a,b}
  })
  for(const row of rows){
    const w=weights.get(row.seed)
    if(!row.x||!w)continue
    const {a,b}=arms[row.code-1],y=reward(row),v=features(row.x,projection)
    for(let i=0;i<n;i++){
      const value=v[i]*w,target=a[i]
      b[i]+=value*y
      for(let j=0;j<=i;j++)target[j]+=value*v[j]
    }
  }
  return {basis:projection,arms:arms.map(({a,b})=>solve(a,b))}
}
export function ensemble(rows,opts){
  assert.ok(Number.isInteger(opts.members)&&opts.members>=2&&opts.members<=64&&
    Number.isInteger(opts.hidden)&&opts.hidden>0&&opts.hidden<=128&&opts.penalty>0)
  const random=rng(opts.seed)
  return validate({risk:opts.risk,margin:opts.margin,
    members:Array.from({length:opts.members},()=>member(rows,random,opts))})
}

export function predictions(rows,model){
  return rows.map(row=>({row,forecast:row.x?predict(model,row.x):null}))
}
// Every eligible outcome is predicted by a fit excluding its full start
// block. The fifth block remains outside all training and selection.
export function crossfit(c,rows,opts){
  const out=[]
  for(let i=0;i<4;i++){
    const train=rows.filter(q=>fold(c,q.seed)!==i&&fold(c,q.seed)<4)
    const test=rows.filter(q=>fold(c,q.seed)===i)
    assert.ok(test.length>0&&train.length>0)
    const model=ensemble(train,{...opts,seed:opts.seed+1+i})
    out.push(...predictions(test,model))
  }
  return out.sort((a,b)=>a.row.seed-b.row.seed||a.row.seat-b.row.seat)
}
export function interval(blocks,seed){
  const r=rng(seed),d=[]
  const center=mean(blocks)
  const se=Math.sqrt(blocks.reduce((s,x)=>s+(x-center)**2,0)/(blocks.length*(blocks.length-1)))
  for(let i=0;i<3000;i++){
    let total=0
    for(let j=0;j<blocks.length;j++)total+=blocks[Math.floor(r()*blocks.length)]
    d.push(total/blocks.length)
  }
  d.sort((a,b)=>a-b)
  return {mean:center,se,lo:d[75],hi:d[2924]}
}
export function estimate(items,policy,seed){
  const counts=names.map(()=>0),blocks=[]
  let matches=0,direct=0,ips=0
  for(let i=0;i<items.length;i+=2){
    let sum=0
    for(let j=i;j<i+2;j++){
      const {row,forecast}=items[j]
      assert.equal(row.seed,items[i].row.seed)
      assert.equal(row.seat,j%2)
      const k=forecast?policy(forecast,row.x):0
      counts[k]++
      if(!k)continue
      const y=reward(row),q=forecast.mean[k],w=k===row.code?names.length-1:0
      matches+= +(w>0)
      direct+=q;ips+=w*y
      sum+=q+w*(y-q)
    }
    blocks.push(sum/2)
  }
  return {starts:blocks.length,matches,counts,direct:direct/items.length,ips:ips/items.length,
    dr:interval(blocks,seed)}
}
export function fit(c,shards,opts=defaults){
  assert.ok(Number.isSafeInteger(opts.seed)&&opts.seed>=1240000000&&opts.seed<1248000000)
  const {rows,hash,usage}=audit(c,shards)
  assert.ok(rows.length>=160)
  const train=rows.filter(q=>fold(c,q.seed)<4),validation=rows.filter(q=>fold(c,q.seed)===4)
  const ridge=oldFit(c,shards)
  const oof=crossfit(c,train,opts)
  const grid=[.5,.75,1,1.25].map(risk=>{
    const summary=estimate(oof,p=>choose(p,{risk,margin:opts.margin}),opts.seed)
    return {risk,...summary,lower:summary.dr.mean-summary.dr.se}
  })
  // Avoid tuning on a small pilot. On a large archive use only cross-fit
  // predictions to choose the risk level, then assess on untouched blocks.
  const selected=train.length<1024?opts.risk:grid.reduce((a,b)=>a.lower>b.lower?a:b).risk
  const model=ensemble(train,{...opts,risk:selected})
  const test=predictions(validation,model)
  const policies={Response:p=>choose(p,model),Greedy:p=>choose(p,{risk:0,margin:0}),
    Ridge:(_,x)=>ridgeChoice(ridge.model.contact.model,x),Fixed:()=>ridge.fixed}
  const logged=Object.fromEntries(Object.entries(policies).map(([k,p])=>[k,estimate(test,p,opts.seed)]))
  return {hash,usage,train:train.length,validation:validation.length,opts,selected,grid,logged,
    fixed:ridge.fixed,ridge:ridge.model.contact,model:{...c.pilot,response:{start:c.start,model}}}
}

if(import.meta.main){
  const [name,input,...files]=process.argv.slice(2)
  assert.match(name,/^response-[a-z0-9-]+$/)
  const result=fit(read(input),files.map(read))
  console.log(result.selected,result.logged)
  save('runs/s7/'+name+'.json',result)
}
