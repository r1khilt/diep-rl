import assert from 'node:assert/strict'
import {design,load} from './run.js'
import {report} from './report.js'

// The schedule rotates through all modes before it repeats a cell. Sort
// within cells so the viewer can represent each seed as start + i * step.
export function compare(stage){
  assert.ok(['radial','rapid'].includes(stage))
  const {players:[pilot,Spoke],bench}=design(stage)
  const p=load(stage),meta=report(stage,p)
  assert.deepEqual(meta,load('report').records[stage])
  const base=stage==='radial'?'Variable':'Rapid5',players={[base]:pilot,Spoke}
  const conditions=Array.from(new Set(p.rows.map(([q])=>q.mode)))
  const n=p.rows.length/(2*conditions.length*Object.keys(bench).length)
  const byCell=Map.groupBy(p.rows,([r])=>r.mode+'/'+r.enemy)
  const games={[base]:[],Spoke:[]}
  for(const condition of conditions)for(const enemy of Object.keys(bench)){
    const cell=byCell.get(condition+'/'+enemy)
    assert.equal(cell.length,2*n)
    for(const [{seed,seat},rows] of cell)for(const [i,k] of Object.keys(players).entries()){
      const [result,ticks]=rows[i]
      games[k].push({enemy,condition,seed,seat,result,ticks})
    }
  }
  const seed=Math.min(...games[base].map(r=>r.seed))
  const spec={seed,n,players,bench,conditions,limit:1500}
  return {spec,games,step:Math.max(16,Object.keys(bench).length)*conditions.length,base}
}
