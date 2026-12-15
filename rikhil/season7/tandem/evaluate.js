// Score policies by replaying the decision on its actual delivered prefix.
// Each possible continuation has already been simulated to completion.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {config,tag,router} from './recipe.js'
import {schedule,verify as check} from './collect.js'
import {controllers,path,unpack} from './archive.js'
import {names,choose,prediction} from './index.js'
import {values as tree} from '../luff/tree.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'

export function dataset(key,fit='pilot',variant='both'){
  assert.ok(['dev','transfer'].includes(key))
  const c=config(key)
  assert.equal(c.parts,1)
  const p=read(path(fit,variant)),players=controllers(fit,p,variant)
  const train=config(fit)
  const used=new Set()
  for(let i=0;i<train.parts;i++)for(const {seed} of schedule(config(fit,i)))used.add(seed)
  assert.ok(schedule(c).every(row=>!used.has(row.seed)))
  if(key==='transfer'){
    const old=new Set(Object.values(train.bench).map(digest))
    assert.ok(Object.values(c.bench).every(w=>!old.has(digest(w))))
  }
  return {...c,players}
}
export function score(spec,p){
  const {players,...c}=spec
  const counts=check(c,p),tasks=schedule(c)
  const order=Object.keys(players)
  const rows=Object.fromEntries(order.map(k=>[k,[]]))
  let upper=0,base=0
  for(const [i,task] of tasks.entries()){
    const {at,history,rows:games}=p.records[i]
    const packed=unpack(history),cache=new Map()
    upper+=(1+Math.max(...games.map(r=>r[0])))/2
    base+=(1+games[0][0])/2
    for(const id of order){
      const {constant,nets,forest,margin,penalty}=players[id]
      let code=0
      if(at!==null){
        if(constant!==undefined)code=constant
        else{
          const key=forest??nets
          if(!cache.has(key))cache.set(key,forest?tree(forest,packed):prediction(packed,nets))
          code=choose(cache.get(key),margin,penalty)
        }
      }
      const [result,ticks]=games[code]
      rows[id].push({...task,tank:c.bench[task.enemy].build.tank,at,code,ticks,result})
    }
  }
  // The collector interleaves opponents across repetitions. Restore
  // cell-contiguous ordering for the paired score and browser display.
  const grouped={}
  for(const id of order){
    const cells=new Map()
    for(const r of rows[id]){
      const key=r.condition+'/'+r.enemy
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(r)
    }
    grouped[id]=[...cells.values()].flat()
  }
  return {counts,rows:grouped,base,upper}
}
export function analyze(c,p){
  const {counts,rows,upper,base}=score(c,p)
  const pairs=Object.fromEntries(Object.entries(rows).map(([id,r])=>{
    const choices=names.map((_,k)=>r.filter(g=>g.code===k).length)
    return [id,{...table(r,rows.Pilot,c.seed,false),choices}]
  }))
  return {counts,upper,base,pairs}
}
export function replaySpec(c,id){
  const model=c.players[id]
  assert.ok(model&&model.experts===router.experts)
  return {...c,players:{Pilot:c.pilot,[id]:id==='Pilot'?c.pilot:{...c.pilot,tandem:model}}}
}
if(import.meta.main){
  const [op,key,fit='pilot',variant='both']=process.argv.slice(2)
  assert.ok(['save','report'].includes(op))
  const c=dataset(key,fit,variant)
  const dest='season7/tandem/'+key+'.json'
  const p=read(op==='save'?'runs/s7/'+tag(key,0)+'.json':dest)
  const {counts,upper,base,pairs}=analyze(c,p)
  if(op==='save')save(dest,p)
  console.log(key,counts,'pilot',base,'hindsight upper bound',upper)
  for(const [id,{after:a,delta:d,choices}] of Object.entries(pairs)){
    console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),choices.join('/'))
  }
}
