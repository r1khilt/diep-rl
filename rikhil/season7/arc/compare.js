// Convert the interleaved opponent and camera rotation to two-seat cells.
// The original records remain authoritative for timing and interventions.
import assert from 'node:assert/strict'
import {design,load,model} from '../spindle/rock/run.js'

export function compare(stage){
  assert.ok(['repeat','novel','stock','ablate'].includes(stage))
  const ids=stage==='ablate'?['Rapid5','Arc','Defense','Search']:['Rapid5','Arc']
  return rotation(stage,ids,{design,load,model})
}
export function rotation(stage,ids,{design,load,model}){
  const {tasks,players:arms,bench}=design(stage),{rows,players:saved}=load(stage)
  assert.deepEqual(saved,arms)
  assert.equal(rows.length,tasks.length)
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(ids.length,arms.length)
  const games=Object.fromEntries(ids.map(k=>[k,[]])),cells=new Map()
  for(const [i,[task,g]] of rows.entries()){
    assert.deepEqual(task,tasks[i])
    assert.equal(g.length,ids.length)
    const key=task.enemy+'/'+task.mode
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(i)
  }
  for(const indices of cells.values())for(const i of indices){
    const [{seed,seat,enemy,mode:condition},out]=rows[i]
    for(const [j,[result,ticks]] of out.entries())
      games[ids[j]].push({seed,seat,enemy,condition,result,ticks,tank:bench[enemy].build.tank})
  }
  const conditions=Array.from(new Set(tasks.map(x=>x.mode)))
  const players=Object.fromEntries(ids.map((k,i)=>[k,model(arms[i])]))
  const n=tasks.length/(2*cells.size)
  return {spec:{seed:tasks[0].seed,n,bench,players,conditions,limit:1500},games,step:32*conditions.length}
}
