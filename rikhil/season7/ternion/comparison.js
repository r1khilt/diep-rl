import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {plans} from './confirm.js'
import {load,schedule} from './setup.js'

export function ledger(){
  const record=load('ledger')
  assert.equal(record.policy,digest(load('local')))
  let games=0,ticks=0
  for(const [k,v] of Object.entries(record.stages)){
    const q=load(k)
    assert.equal(v.hash,digest(q))
    const rows=k==='probe'?q.map(r=>r[1]):k==='train'?q.rows.flatMap(r=>r.results):q.flatMap(r=>r[1])
    assert.equal(v.games,rows.length)
    assert.equal(v.ticks,rows.reduce((n,r)=>n+r[1],0))
    games+=v.games
    ticks+=v.ticks
  }
  assert.deepEqual([games,ticks],[record.games,record.ticks])
  return {games,ticks}
}
export function comparison(k,data=load(k)){
  const [seed,n,conditions,bench]=plans[k]
  const tasks=schedule(...plans[k]),step=conditions.length*Object.keys(bench).length
  assert.equal(data.length,tasks.length)
  const spec={seed,n,conditions,bench,players:{Lumen:'Lumen',Bearing:8,Learned:digest(load('local'))}}
  const games={Lumen:[],Bearing:[],Learned:[]}
  for(let i=0;i<step;i++)for(let j=0;j<n;j++)for(let seat=0;seat<2;seat++){
    const id=2*(i+j*step)+seat,[task,results]=data[id]
    assert.deepEqual(task,tasks[id])
    assert.equal(results.length,3)
    for(const [idx,name] of Object.keys(games).entries()){
      const [result,ticks]=results[idx]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=1500)
      games[name].push({...task,result,ticks,condition:task.mode})
    }
  }
  return {spec,games,step}
}
