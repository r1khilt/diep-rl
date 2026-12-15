// A loss costs two wins in this diagnostic. These are evaluation weights.
// The fitted trees and their training return do not use this metric.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'

const utility=r=>r===-1?-2:r===1?1:0
export function pairedRisk(rows,reference,seed){
  assert.equal(rows.length,reference.length)
  const modes=new Map(),seen=new Set()
  let sum=0
  const key=r=>[r.condition,r.enemy,r.seed,r.seat]
  for(const [i,g] of rows.entries()){
    const base=reference[i]
    assert.deepEqual(key(g),key(base))
    const id=key(g).join('/')
    assert.ok(!seen.has(id))
    seen.add(id)
    assert.ok([-1,0,1].includes(g.result)&&[-1,0,1].includes(base.result))
    if(!modes.has(g.condition))modes.set(g.condition,new Map())
    const group=modes.get(g.condition)
    if(!group.has(g.seed))group.set(g.seed,[0,0])
    const b=group.get(g.seed),diff=utility(g.result)-utility(base.result)
    b[0]+=diff
    b[1]++
    sum+=diff
  }
  if(!rows.length)throw Error('No games')
  const groups=[...modes.values()].map(m=>[...m.values()])
  const random=rng(seed),samples=[]
  for(let rep=0;rep<4000;rep++){
    let total=0,games=0
    for(const group of groups)for(let j=0;j<group.length;j++){
      const [value,n]=group[Math.floor(random()*group.length)]
      total+=value;games+=n
    }
    samples.push(total/games)
  }
  samples.sort((a,b)=>a-b)
  return {mean:sum/rows.length,lo:samples[100],hi:samples[3899],starts:groups.flat().length}
}

export function assess(run){
  const {records,seed}=run,summary={}
  for(const [id,games] of Object.entries(records)){
    const net=games.reduce((n,g)=>n+utility(g.result),0)
    summary[id]={net,perGame:net/games.length,vsPilot:pairedRisk(games,records.Kestrel,seed)}
    if(id==='Shadow')summary[id].vsDuelist=pairedRisk(games,records.Duelist,seed)
  }
  return summary
}

if(import.meta.main){
  const [source,name='duelist-risk']=process.argv.slice(2)
  assert.ok(/^duelist[\w.-]+$/.test(name))
  const summary=assess(read(source))
  console.log(summary)
  save('runs/s7/'+name+'.json',{source,summary})
}
