// Re-index an interleaved schedule into fixed two-seat cells. The start
// increments by 16 * 14 within each cell and depends on the opponent.
import assert from 'node:assert/strict'
import {design,load,model} from './run.js'

export function compare(stage){
  assert.ok(['opening','repeat','novel','control'].includes(stage))
  const {tasks,arms,bench}=design(stage),{rows,arms:saved}=load(stage)
  assert.deepEqual(saved,arms)
  assert.equal(rows.length,tasks.length)
  const games={Rapid5:[],Spindle:[]},cells=new Map()
  for(const [i,[task,g]] of rows.entries()){
    assert.deepEqual(task,tasks[i])
    assert.equal(g.length,2)
    const key=task.enemy+'/'+task.mode
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(i)
  }
  const ids=Object.keys(games)
  for(const indices of cells.values())for(const i of indices){
    const [{seed,seat,enemy,mode:condition},out]=rows[i]
    for(const [j,[result,ticks]] of out.entries())
      games[ids[j]].push({seed,seat,enemy,condition,result,ticks,tank:bench[enemy].build.tank})
  }
  const conditions=Array.from(new Set(tasks.map(x=>x.mode)))
  const players=Object.fromEntries(ids.map((k,i)=>[k,model(arms[i])]))
  const n=tasks.length/(2*cells.size)
  return {spec:{seed:tasks[0].seed,n,bench,players,conditions,limit:1500},games,step:16*conditions.length}
}
