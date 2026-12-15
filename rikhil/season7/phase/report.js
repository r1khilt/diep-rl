// Save outcomes in schedule order. Recover the exact seed and seat of
// every game using only its row number and the compact schedule.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
const report={}
for(const stem of ['fresh','stable','native','verify','cover','final']){
  const run=read('runs/s7/phase7-'+stem+'.json')
  const {records,reports,n}=run
  const first=run.start??run.seed
  const modes=[...new Set(records.Cross.map(r=>r.condition))]
  const opponents=[...new Set(records.Cross.map(r=>r.enemy))]
  const results={}
  for(const [id,rows] of Object.entries(records)){
    const outcomes=rows.map((r,i)=>{
      assert.equal(r.seed,first+Math.floor(i/2))
      assert.equal(r.seat,i%2)
      assert.equal(r.condition,modes[Math.floor(i/(2*n*opponents.length))])
      assert.equal(r.enemy,opponents[Math.floor(i/(2*n))%opponents.length])
      return r.result
    })
    const diff=interval(rows,records.Cross,4000,first)
    assert.deepEqual(diff,reports[id].diff)
    results[id]={diff,outcomes}
  }
  report[stem]={first,n,modes,opponents,results}
}
save('season7/phase/outcomes.json',report)
