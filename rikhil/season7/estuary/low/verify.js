import {save} from '../../../season6/common.js'
import {match} from '../../polar/bench.js'
import {digest} from '../../matched.js'
import {path,screen,transfer,load,group} from './recipe.js'
import {schedule,spec} from './run.js'
import {select,analyze} from './study.js'
import assert from 'node:assert/strict'
export function verify(full=false){
 const choice=select(load('screen'))
 assert.deepEqual(choice,load('choice'))
 const stats={games:0,ticks:0,ms:0,replayed:0,records:{},builds:{}}
 const seen=new Set()
 for(const [name,c] of Object.entries({screen,...transfer(choice.winner)})){
  const data=load(name),{rows,config,usage}=data
  assert.deepEqual(spec(c),config)
  const slots=schedule(config)
  assert.equal(slots.length,rows.length)
  const ids=Object.keys(c.actors)
  for(const id of ids)stats.builds[id]=c.actors[id].build
  let games=0,ticks=0
  const replayed=new Set()
  for(const [i,q] of slots.entries()){
   const key=q.seed+'/'+q.seat
   assert.ok(!seen.has(key));seen.add(key)
   if(!q.seat)assert.deepEqual({...q,seat:1},slots[i+1])
   assert.equal(rows[i].length,ids.length)
   const sample=[group(q.enemy),q.condition,q.seat].join('/')
   for(const [j,id] of ids.entries()){
    const g=rows[i][j],[r,t,d,a,b]=g
    assert.equal(r,Number(a>0)-Number(b>0));assert.equal(d,Number(a>0&&b>0))
    assert.ok(t>0&&t<=1500)
    games++;ticks+=t
    if(full||!replayed.has(sample)){
     assert.deepEqual(match({players:c.actors,bench:c.bench,limit:1500},q,id),g)
     stats.replayed++
    }
   }
   replayed.add(sample)
  }
  assert.equal(usage.jobs,games);assert.equal(usage.ticks,ticks)
  stats.games+=games;stats.ticks+=ticks;stats.ms+=usage.ms;stats.records[name]=digest(data)
  if(name!=='screen')assert.deepEqual(analyze(data),load(name+'-report'))
 }
 return stats
}
if(import.meta.main){
 const a=verify(process.argv.includes('--full'))
 console.log(a);save(path('audit'),a)
}
