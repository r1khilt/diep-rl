// Collapse the two layouts on each start before drawing paired intervals.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {score} from '../resync/report.js'
import {interval} from '../stats.js'
import {comparison} from './links.js'
import {digest} from '../matched.js'

export function estimates(result){
  const {ids,rivals,profiles,conditions,seed,count}=result
  assert.deepEqual(ids,['Squall','Snap'])
  assert.deepEqual(rivals,Object.keys(comparison.bench))
  assert.deepEqual([conditions,seed,count,Object.keys(profiles)],
    [comparison.conditions,comparison.seed,comparison.count,Object.keys(comparison.profiles)])
  const out={}
  for(const mode of Object.keys(profiles)){
    const {records,panels}=result.stats[mode]
    const [a,b]=records.map((list,i)=>{
      const rows=[]
      for(const layout of conditions)for(const name of rivals)
        for(let j=0;j<count;j++)for(const seat of [0,1])
          rows.push({seed:seed+j,seat,enemy:name+'/'+layout,name,condition:mode,result:list[rows.length]})
      assert.equal(list.length,rows.length)
      const check=panels.all[i]
      for(const [k,v] of Object.entries({w:1,l:-1,d:0}))assert.equal(rows.filter(g=>g.result===v).length,check[k])
      return rows
    })
    const subset=fn=>interval(b.filter(fn),a.filter(fn),4000,seed)
    out[mode]={all:subset(()=>true),seen:subset(r=>rivals.indexOf(r.name)<2),
      extra:subset(r=>rivals.indexOf(r.name)>=2)}
    assert.deepEqual(out[mode].all,result.stats[mode].gain)
  }
  return out
}
if(import.meta.main){
  const raw=read('runs/s7/transfer7-lookout.json')
  const result=score(raw,comparison,'Squall','Snap')
  const changes=estimates(result)
  save('season7/lookout/timing.json',{input:digest(comparison),result,changes,usage:raw.usage})
  console.table(Object.fromEntries(Object.entries(changes).map(([k,q])=>[k,q.all])))
}
