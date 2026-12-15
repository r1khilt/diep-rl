// Align sibling-engine arms from independent processes by starting position
// and split the two camera conventions before estimating uncertainty.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {tasks} from '../polar/away.js'
import {table} from '../polar/paired.js'
import {arm,path,verify,cases} from './away.js'

export const ids=['Haven2','Rapid5','Rapid7']
export function unpack(id,mode,load=k=>read(path(id,k))){
  assert.ok(['native','settled'].includes(mode))
  const players={},games={},common=cases[id],schedule=tasks(common)
  let starts
  for(const k of ids){
    const c=arm(id,k),q=verify(c,load(k))
    players[k]=c.players[k]
    const rows=q.records[k],hashes=rows.map(a=>a[3])
    starts??=hashes
    assert.deepEqual(hashes,starts)
    games[k]=schedule.map(({seed,seat,condition,enemy},i)=>{
      const [result,ticks,timeout]=rows[i]
      return {seed,seat,condition,enemy,tank:c.bench[enemy].build.tank,result,ticks,timeout}
    }).filter(q=>q.condition===mode)
  }
  const spec={...common,players,conditions:[mode]}
  return {spec,games}
}
export function summary(id,mode){
  const {spec,games}=unpack(id,mode)
  return Object.fromEntries(ids.slice(1).map(k=>[k,table(games[k],games.Haven2,spec.seed)]))
}
if(import.meta.main){
  for(const id of process.argv.slice(2))for(const mode of ['native','settled']){
    for(const [k,{base:b,after:a,delta:d,grid}] of Object.entries(summary(id,mode)))
      console.log(id,mode,k,[b.w,b.l,b.d],[a.w,a.l,a.d],
        ...[b.mean,a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),grid)
  }
}
