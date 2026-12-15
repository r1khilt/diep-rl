import {read,save} from '../../season6/common.js'
import {file,schedule,specs,game} from './run.js'
import {choose} from './index.js'
import assert from 'node:assert/strict'
// Execute the learned switch in the simulator, checking the entire
// result against the branch selected from the independent rollouts.
export function replay(full=false){
 const model=read(file('local')),result={}
 for(const key of ['fixed','fresh','other']){
  const {rows,config}=read(file(key)),slots=schedule(config),bench=specs[key][0]
  const q=result[key]={played:0,switched:0}
  for(const [i,{x,t,g}] of rows.entries()){
   const id=x?choose(model,x):0
   if(!full&&!id&&i%30>1)continue
   const a=game(slots[i],bench[slots[i].enemy],model)
   assert.deepEqual(a.x,x);assert.equal(a.t,t)
   assert.equal(a.id??0,id);assert.deepEqual(a.g,g[id])
   q.played++;if(id)q.switched++
  }
 }
 return result
}
if(import.meta.main){
 const result=replay(process.argv.includes('--full'))
 console.log(result);save(file('parity'),result)
}
