import assert from 'node:assert/strict'
import {design,model,load} from './run.js'
import {paired} from './stats.js'

export function study(k){
  assert.ok(['repeat','fixed','ablate'].includes(k))
  const data=load(k),{tasks,bench,players:p}=design(k)
  assert.deepEqual(data.players,p)
  assert.deepEqual(data.rows.map(r=>r[0]),tasks)
  assert.deepEqual(data.stats,p.slice(1).map((_,j)=>paired(data.rows,0,j+1)))
  const ids=['Vortex','Lantern','Veto','Cooldown'].slice(0,p.length)
  const players=Object.fromEntries(ids.map((key,i)=>[key,model(p[i])]))
  const conditions=[...new Set(tasks.map(t=>t.mode))]
  const n=tasks.length/(2*conditions.length*Object.keys(bench).length)
  const spec={seed:tasks[0].seed,n,bench,conditions,players,limit:1500}
  const games=Object.fromEntries(ids.map(id=>[id,[]]))
  for(const enemy in bench)for(const condition of conditions){
    for(const [task,group] of data.rows){
      if(task.mode!==condition||task.enemy!==enemy)continue
      assert.equal(group.length,ids.length)
      for(const [i,[result,ticks]] of group.entries()){
        assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=spec.limit)
        games[ids[i]].push({...task,condition,result,ticks,tank:bench[enemy].build.tank})
      }
    }
  }
  return {spec,games,step:32*conditions.length}
}
