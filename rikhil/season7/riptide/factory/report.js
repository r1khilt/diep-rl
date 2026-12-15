// Rebuild every schedule from its compact, player-relative outcomes.
import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {interval} from '../../stats.js'
import {pages,variants} from './screen.js'

const archive='season7/riptide/factory/results.json'
const enemies=['Veer','Quay']
function collect(){
  const records={}
  for(const stage of Object.keys(pages)){
    const {seed,n,modes,rivals,usage,results}=read('runs/s7/riptide-factory-'+stage+'.json')
    const rows={}
    for(const [id,q] of Object.entries(results)){
      assert.deepEqual(q.factory,variants[id])
      rows[id]=q.results
    }
    records[stage]={seed,n,modes,rivals,games:usage.jobs,ticks:usage.ticks,rows}
  }
  return records
}
const counts=rows=>[1,-1,0].map(k=>rows.filter(r=>r.result===k).length)
export function report(records){
  const seen=new Set(),summary={}
  let games=0
  for(const [name,[seed,n,modes,roster]] of Object.entries(pages)){
    const block=records[name]
    assert.deepEqual([block.seed,block.n,block.modes,block.rivals],[seed,n,modes,enemies])
    assert.deepEqual(Object.keys(block.rows),['Jetty',...roster])
    const schedule=modes.flatMap((condition,i)=>enemies.flatMap(enemy=>Array.from({length:2*n},(_,j)=>({
      condition,enemy,seat:j%2,seed:seed+i*100+(j>>1)
    }))))
    for(const id of new Set(schedule.map(q=>q.seed))){
      assert.ok(!seen.has(id)&&id>=1902850000&&id<1902900000)
      seen.add(id)
    }
    assert.equal(block.games,schedule.length*(roster.length+1))
    games+=block.games
    const rows={}
    for(const [id,values] of Object.entries(block.rows)){
      assert.equal(values.length,schedule.length)
      assert.ok(values.every(v=>[-1,0,1].includes(v)))
      rows[id]=schedule.map((r,i)=>({...r,result:values[i]}))
    }
    summary[name]=Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,counts(r)]))
    if(name==='check'){
      for(const key of ['All',...enemies,...modes]){
        const pick=rows=>rows.filter(r=>key==='All'||key===r.enemy||key===r.condition)
        summary[key]=Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,counts(pick(r))]))
        summary[key].delta=interval(pick(rows.Echo),pick(rows.Jetty))
        summary[key].vsSquall=interval(pick(rows.Echo),pick(rows.Squall))
      }
    }
  }
  return {games,starts:seen.size,summary}
}
if(import.meta.main){
  const records=process.argv[2]==='publish'?collect():read(archive)
  if(process.argv[2]==='verify')assert.deepEqual(collect(),records)
  const result=report(records)
  if(process.argv[2]==='publish')save(archive,records)
  console.log(JSON.stringify(result,null,2))
}
