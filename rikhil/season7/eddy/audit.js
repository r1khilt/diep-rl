import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {file,schedule,baseline} from './games.js'
import {digest} from '../matched.js'
import {dev,targets} from './field.js'
import {panels,report} from './verify.js'
import {arms} from './trials.js'
import {variants} from './secondary.js'
export function audit(){
 const result={jobs:0,ticks:0,ms:0,baseline:digest(baseline),panels:{}},starts=new Set()
 const local=read(file('local'))
 assert.deepEqual(local,variants().Mirror)
 const specs={train:[targets,2030010000,dev,4],trials:[targets,2030020000,dev,4],secondary:[targets,2030030000,dev,5],...panels}
 for(const [name,[bench,seed,conditions,n]] of Object.entries(specs)){
  const data=read(file(name))
  const {config,players,rows,usage}=data
  assert.deepEqual(config,{seed,conditions,n,limit:1500,enemies:Object.keys(bench)})
  const expected={train:{Variable:null},trials:arms(),secondary:variants()}[name]??{Variable:null,Eddy:local}
  assert.deepEqual(expected,players)
  const slots=schedule(config)
  for(const {seed,seat} of slots){
   const key=seed+'/'+seat
   assert.ok(!starts.has(key));starts.add(key)
  }
  assert.deepEqual(Object.keys(rows),Object.keys(players))
  let ticks=0,jobs=0
  for(const [k,row] of Object.entries(rows)){
   assert.equal(row.length,slots.length)
   for(const [i,g] of row.entries()){
    const [r,t,x,y,changes]=g
    assert.equal(r,Number(x>0)-Number(y>0))
    assert.ok(t>0&&t<=1500)
    if(!changes&&k!=='Variable')assert.deepEqual(g.slice(0,4),rows.Variable[i].slice(0,4))
    ticks+=t;jobs++
   }
  }
  assert.equal(ticks,usage.ticks);assert.equal(jobs,usage.jobs)
  result.jobs+=jobs;result.ticks+=ticks;result.ms+=usage.ms
  result.panels[name]=report(data)
 }
 const cost=read(file('cost'))
 for(const k of ['Variable','Eddy'])assert.equal(cost.median[k],cost.groups.all[k].toSorted((a,b)=>a-b)[3])
 result.cost={frames:cost.frames,median:cost.median}
 return result
}
if(import.meta.main){
 const result=audit()
 save(file('audit'),result)
 const {panels,...counts}=result
 console.log(counts)
}
