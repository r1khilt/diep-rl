import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {plans} from './confirm.js'
import {Vortex} from './bench.js'
import {load,tasks} from './run.js'

export function study(k){
  assert.ok(Object.hasOwn(plans,k))
  const [seed,n,conditions,bench]=plans[k],model=load('local'),raw=load(k)
  const ledger=load('ledger'),step=conditions.length*Object.keys(bench).length
  assert.equal(digest(raw),ledger.stages[k].digest)
  assert.equal(digest(model),ledger.model)
  assert.deepEqual(raw.rows.map(q=>q[0]),tasks(...plans[k]))
  const spec={seed,n,limit:1500,conditions,bench,players:{Vortex,Keelson:{pilot:Vortex,model}}}
  const games={Vortex:[],Keelson:[]}
  let jobs=0,ticks=0
  for(const mode of conditions)for(const enemy of Object.keys(bench)){
    for(const [task,g,rerun] of raw.rows){
      if(task.mode!==mode||task.enemy!==enemy)continue
      assert.equal(g.length,2)
      assert.equal(typeof rerun,'boolean')
      if(!rerun)assert.deepEqual(g[0],g[1])
      for(const [j,id] of Object.keys(games).entries()){
        const [result,t,a,b]=g[j]
        assert.equal(result,Number(a>0)-Number(b>0))
        assert.ok(Number.isInteger(t)&&t>0&&t<=spec.limit)
        if(!j||rerun){jobs++;ticks+=t}
        games[id].push({...task,result,ticks:t,condition:mode,tank:bench[enemy].build.tank})
      }
    }
  }
  assert.deepEqual([jobs,ticks],[ledger.stages[k].games,ledger.stages[k].ticks])
  return {spec,games,step}
}
