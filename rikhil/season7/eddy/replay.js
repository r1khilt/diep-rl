import {read} from '../../season6/common.js'
import {game,file,baseline,schedule} from './games.js'
import {targets} from './field.js'
import {panels} from './verify.js'
import assert from 'node:assert/strict'
export function replay(full=false){
 let count=0
 for(const key of ['train','trials','secondary',...Object.keys(panels)]){
  const {rows,config,players}=read(file(key)),slots=schedule(config)
  const bench=panels[key]?.[0]??targets
  for(const [k,p] of Object.entries(players)){
   const w=p?{...baseline,eddy:p}:baseline
   for(const [i,q] of slots.entries()){
    if(!full&&i%(slots.length/2)>=2)continue
    assert.deepEqual(game(q,w,bench[q.enemy],config.limit),rows[k][i])
    count++
   }
  }
 }
 return count
}
if(import.meta.main)console.log('Exact replay',replay(process.argv.includes('--full')))
