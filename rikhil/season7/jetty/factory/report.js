import {read} from '../../../season6/common.js'
import {interval} from '../../stats.js'
import assert from 'node:assert/strict'

const archive='season7/jetty/factory/results.json'
const stages=['screen','refine','motion','select','check']
function collect(){
  const records={}
  for(const stage of stages){
    const {seed,n,modes,rivals,usage,results}=read('runs/s7/jetty-factory-'+stage+'.json')
    const outcomes=Object.fromEntries(Object.entries(results).map(([name,row])=>[name,row.results]))
    records[stage]={seed,n,modes,rivals,jobs:usage.jobs,ticks:usage.ticks,outcomes}
  }
  return records
}
const records=read(archive)
if(process.argv[2]==='verify')assert.deepEqual(collect(),records)
let games=0
for(const stage of stages){
  const {seed,n,modes,rivals,jobs,outcomes}=records[stage]
  const schedule=modes.flatMap((condition,i)=>rivals.flatMap(enemy=>
    Array.from({length:n*2},(_,j)=>({condition,enemy,seed:seed+1000*i+(j>>1),seat:j%2}))))
  assert.equal(jobs,Object.keys(outcomes).length*schedule.length)
  games+=jobs
  let control
  for(const [name,values] of Object.entries(outcomes)){
    assert.equal(values.length,schedule.length)
    assert.ok(values.every(v=>[-1,0,1].includes(v)))
    const rows=schedule.map((r,i)=>({...r,result:values[i]}))
    if(name==='Squall')control=rows
    const counts=group=>[1,-1,0].map(code=>group.filter(g=>g.result===code).length)
    console.log(stage,name,counts(rows))
    if(stage==='check'){
      for(const enemy of rivals)console.log(enemy,counts(rows.filter(g=>g.enemy===enemy)))
      for(const mode of modes)console.log(mode,counts(rows.filter(g=>g.condition===mode)))
      console.log(interval(rows,control))
    }
  }
}
console.log('Games',games)
