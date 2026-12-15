import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {file} from './run.js'
import {choose} from './index.js'
// Piecewise constant regressions for matched outcome differences. The
// two seats of a start enter the same subsample, without replacement.
function grow(samples,random,depth,min){
 const total=samples.reduce((s,q)=>s+q.y,0)
 const leaf=()=>+(total/(samples.length+4)).toFixed(6)
 if(depth===0||samples.length<2*min)return leaf()
 let best=0,split
 for(let i=0;i<28;i++){
  const j=Math.floor(random()*samples[0].x.length)
  const threshold=samples[Math.floor(random()*samples.length)].x[j]
  let left=0,sum=0
  for(const q of samples)if(q.x[j]<=threshold){left++;sum+=q.y}
  const right=samples.length-left
  if(left<min||right<min)continue
  const gain=sum*sum/left+(total-sum)**2/right-total*total/samples.length
  if(gain>best){best=gain;split=[j,threshold]}
 }
 if(!split)return leaf()
 const [j,t]=split,a=[],b=[]
 for(const q of samples)(q.x[j]<=t?a:b).push(q)
 return [j,t,grow(a,random,depth-1,min),grow(b,random,depth-1,min)]
}
export function fit(rows,seed=2040900000,count=96,decisive=false){
 const random=rng(seed)
 const forest=[1,2].map(id=>Array.from({length:count},(_,i)=>{
  const samples=[]
  for(let k=0;k<rows.length;k+=2){
   if(random()>.8)continue
   for(const q of [rows[k],rows[k+1]])if(q?.x&&(!decisive||q.g[id][0]!==q.g[0][0]))
    samples.push({x:q.x,y:(q.g[id][0]-q.g[0][0])/2})
  }
  return grow(samples,random,7,decisive?(i%2?3:6):(i%2?8:16))
 }))
 return {forest,threshold:0}
}
export function tally(rows,rule){
 const result={counts:[0,0,0],selected:[0,0,0],better:0,worse:0,converted:0,lost:0,delta:0}
 for(const {x,g} of rows){
  const id=!x?0:typeof rule==='number'?rule:choose(rule,x)
  const r=g[id][0],b=g[0][0]
  result.counts[1-r]++;result.selected[id]++
  result.delta+=(r-b)/2
  if(r>b)result.better++
  if(r<b)result.worse++
  if(r===1&&b===-1)result.converted++
  if(r===-1&&b===1)result.lost++
 }
 return result
}
export function select(train,valid){
 const raw=fit(train)
 const options=[.06,.03,.01,0].map(threshold=>{
  const stats=tally(valid,{...raw,threshold})
  return {threshold,stats,value:stats.delta-.25*stats.worse}
 })
 // Keep a measurable candidate even if validation is negative. An
 // always-abstain result is the Haven2 control, never a new champion.
 const active=options.filter(q=>q.stats.selected[0]<valid.length)
 const best=active.sort((a,b)=>b.value-a.value)[0]??options.at(-1)
 const staticId=tally(train,1).delta>=tally(train,2).delta?1:2
 return {model:{...raw,threshold:best.threshold},options,staticId}
}
if(import.meta.main){
 const {model,options,staticId}=select(read(file('train')).rows,read(file('valid')).rows)
 save(file('local'),model);save(file('selection'),{options,staticId})
 console.log(options,staticId,model.threshold)
}
