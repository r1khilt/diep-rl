import {match} from '../polar/bench.js'
import {load,first,schedule,spec,file} from './run.js'
import {save} from '../../season6/common.js'
import {responseSpec,leagueSpec} from './response.js'
import {evaluation} from './assess.js'
import {inspect} from './solver.js'
import {score} from './score.js'
import assert from 'node:assert/strict'
export function replay(full=false){
 const {policy,panels}=evaluation(),initial=load('first'),screen=load('screen')
 assert.deepEqual(inspect(initial),load('initial'))
 const specs={first,screen:responseSpec(initial),league:leagueSpec(initial,screen),...panels}
 const seen=new Set(),stats={jobs:0,ticks:0,ms:0,replayed:0}
 for(const [name,args] of Object.entries(specs)){
  const [players,bench]=args,data=load(name),{config,records,usage}=data
  assert.deepEqual(spec(...args),config)
  const slots=schedule(config)
  assert.equal(slots.length,records.length)
  let jobs=0,ticks=0
  for(const [i,q] of slots.entries()){
   const key=q.seed+'/'+q.seat
   assert.ok(!seen.has(key));seen.add(key)
   if(!q.seat)assert.deepEqual({...q,seat:1},slots[i+1])
   assert.equal(q.ids.length,records[i].length)
   for(const [j,id] of q.ids.entries()){
    const g=records[i][j],[v,t,timeout,a,b]=g
    assert.equal(v,Number(a>0)-Number(b>0))
    assert.equal(timeout,Number(a>0&&b>0));assert.ok(t>0&&t<=1500)
    jobs++;ticks+=t
    // Replay both seats of one player for one start per mode.
    const k=config.conditions.indexOf(q.condition)
    if(full||(i%(slots.length/config.conditions.length)<2&&j===k%q.ids.length)){
     assert.deepEqual(match({players,bench,limit:1500},q,id),g)
     stats.replayed++
    }
   }
  }
  assert.equal(jobs,usage.jobs);assert.equal(ticks,usage.ticks)
  stats.jobs+=jobs;stats.ticks+=ticks;stats.ms+=usage.ms
  if(panels[name])assert.deepEqual(score(data,policy,name==='peers'?2070100000:2070200000),load(name+'-report'))
 }
 return stats
}
if(import.meta.main){
 const result=replay(process.argv.includes('--full'))
 console.log(result);save(file('audit'),result)
}
