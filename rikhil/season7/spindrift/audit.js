import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Vortex,actor} from './index.js'
import {file,load,schedule,game} from './games.js'
import {first} from './scout.js'
import {confirm} from './confirm.js'
import {trial} from './defense.js'
import {refine} from './refine.js'
import {select,studies} from './validation.js'
import {score} from './stats.js'
export const specs=()=>({scout:first,confirm,defense:trial,refine,...studies(select().policy)})
export function replay(key,id,i){
 const spec=specs()[key],packet=load(key)
 assert.deepEqual(packet.spec,spec)
 const q=schedule(spec)[i]
 const expected=packet.rows[id][i]
 const result=game(q,spec.players[id],spec.bench[q.enemy])
 assert.deepEqual(result,expected)
 return {key,id,i,q,result,hash:digest(packet)}
}
export function audit(full=false){
 const result={games:0,ticks:0,ms:0,verified:0,hashes:{},baseline:digest(Vortex)}
 const seen=new Set()
 assert.deepEqual(select(),load('choice'))
 for(const [key,spec] of Object.entries(specs())){
  const data=load(key),slots=schedule(spec)
  assert.deepEqual(data.spec,spec)
  assert.deepEqual(Object.keys(spec.players),Object.keys(data.rows))
  for(const [i,q] of slots.entries())if(!q.seat){
   assert.deepEqual({...q,seat:1},slots[i+1])
   assert.ok(!seen.has(q.seed));seen.add(q.seed)
  }
  let games=0,ticks=0
  for(const [id,row] of Object.entries(data.rows)){
   assert.equal(row.length,slots.length)
   for(const [i,r] of row.entries()){
    const [v,t,x,y,,changes]=r
    assert.ok(t>0&&t<=1500)
    assert.equal(v,Number(x>0)-Number(y>0))
    games++;ticks+=t
    if(!changes&&['Spindrift','AssumeFast'].includes(id))assert.deepEqual(r.slice(0,4),data.rows.Vortex[i].slice(0,4))
    if(full||i<2){
     const q=slots[i]
     const a=['Self','Vortex'].includes(id)?{model:'vortex'}:spec.players[id]
     const b=q.enemy==='Vortex'?{model:'vortex'}:spec.bench[q.enemy]
     assert.deepEqual(game(q,a,b),r);result.verified++
    }
   }
  }
  assert.equal(games,data.usage.games);assert.equal(ticks,data.usage.ticks)
  result.games+=games;result.ticks+=ticks;result.ms+=data.usage.ms
  result.hashes[key]=digest(data)
  if(spec.players.Spindrift)assert.deepEqual(score(data),load(key+'-report'))
 }
 return result
}
if(import.meta.main){
 if(process.argv[2]==='one')console.log(replay(process.argv[3],process.argv[4],Number(process.argv[5])))
 else{
  const a=audit(process.argv.includes('--full'))
  console.log(a);save(file('audit'),a)
 }
}
