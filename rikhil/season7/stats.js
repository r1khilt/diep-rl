// The resampling unit is a start. Keep both seats and all repeated uses of
// that start together. Hold the opponent list and mix of modes fixed.
import {rng} from '../sim/engine.js'
export const score=r=>(r.result+1)/2
export function interval(rows,comparison=null,iterations=4000,seed=73119){
  const key=r=>[r.seed,r.seat,r.condition,r.enemy].join('/')
  const other=comparison&&new Map(comparison.map(r=>[key(r),score(r)]))
  if(other&&(other.size!==comparison.length||comparison.length!==rows.length))throw Error('Unmatched schedule')
  const strata=new Map()
  let sum=0,starts=0
  for(const r of rows){
    const x=score(r)-(other?other.get(key(r)):0)
    if(!Number.isFinite(x)||![-1,0,1].includes(r.result))throw Error('Unmatched record or bad result')
    other?.delete(key(r))
    const name=r.condition||r.mode
    if(!strata.has(name))strata.set(name,new Map())
    const blocks=strata.get(name)
    if(!blocks.has(r.seed)){blocks.set(r.seed,[0,0]);starts++}
    const b=blocks.get(r.seed)
    b[0]+=x
    b[1]++
    sum+=x
  }
  if(!rows.length||other?.size)throw Error('Missing games')
  const random=rng(seed),a=[]
  const groups=[...strata.values()].map(g=>[...g.values()])
  for(let i=0;i<iterations;i++){
    let total=0,n=0
    for(const group of groups)for(let j=0;j<group.length;j++){
      const sample=group[Math.floor(group.length*random())]
      total+=sample[0]
      n+=sample[1]
    }
    a.push(total/n)
  }
  a.sort((x,y)=>x-y)
  return {mean:sum/rows.length,lo:a[Math.floor(iterations*.025)],hi:a[Math.ceil(iterations*.975)-1],starts}
}
