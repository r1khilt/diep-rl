// The league stores a matrix for each assignment. Reconstruct the exact
// single-pilot records here. Mixtures stay in the expected-payoff report.
import assert from 'node:assert/strict'
import {spec,schedule,load} from './run.js'
import {evaluation} from './assess.js'
import {leagueSpec} from './response.js'
import {study} from './factory.js'

export function compare(key,read=load){
  const args=key==='factory'?study:key==='league'?leagueSpec(load('first'),load('screen')):evaluation().panels[key]
  assert.ok(args)
  const [players,bench,seed,conditions,n]=args
  const {config,records,usage}=read(key)
  assert.deepEqual(config,spec(...args))
  const jobs=schedule(config),names=Object.keys(players)
  assert.equal(jobs.length,records.length)
  assert.equal(usage.jobs,jobs.length*names.length)
  let ticks=0
  const games=Object.fromEntries(names.map(id=>[id,[]]))
  for(const [i,{ids,...q}] of jobs.entries()){
    assert.deepEqual(ids,names)
    assert.equal(records[i].length,ids.length)
    for(const [j,id] of ids.entries()){
      const [result,t,timeout,own,foe]=records[i][j]
      assert.ok(records[i][j].length===5&&records[i][j].every(Number.isFinite))
      assert.equal(result,Number(own>0)-Number(foe>0))
      assert.equal(timeout,Number(own>0&&foe>0))
      assert.ok(Number.isInteger(t)&&t>0&&t<=config.limit&&(!timeout||t===config.limit))
      ticks+=t
      games[id].push({...q,result,ticks:t,timeout,tank:bench[q.enemy].build.tank})
    }
  }
  assert.equal(ticks,usage.ticks)
  return {spec:{players,bench,seed,conditions,n,limit:config.limit},games}
}
