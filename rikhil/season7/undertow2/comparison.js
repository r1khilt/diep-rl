import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {path} from './game.js'
import {panel,check} from './run.js'
import {diagnostic} from './hidden.js'

export function comparison(key,data=read(path(key))){
  assert.ok(['confirm','unseen'].includes(key))
  check(key,data)
  const {roster:bench,arms,jobs}=panel(key),players={...arms}
  const conditions=[...new Set(jobs.map(q=>q.condition))]
  const step=conditions.length*Object.keys(bench).length
  const n=jobs.length/(2*step)
  assert.equal(n,3)
  let hidden
  if(key==='confirm'){
    const q=read(path('hidden'))
    diagnostic(q,data)
    hidden=q.results
    players.Hidden={aim:true,onlyHidden:true}
  }
  const games=Object.fromEntries(Object.keys(players).map(id=>[id,[]]))
  for(let c=0;c<step;c++)for(let j=0;j<n;j++)for(let seat=0;seat<2;seat++){
    const i=(c+j*step)*2+seat
    const {job,out}=data.rows[i]
    assert.equal(job.seat,seat)
    for(const [id,g] of Object.entries(games)){
      const [result,ticks,hp,other]=id==='Hidden'?hidden[i]:out[id]
      assert.equal(result,+(hp>0)-+(other>0))
      assert.ok(ticks>0&&ticks<=1500)
      g.push({...job,result,ticks,tank:bench[job.enemy].build.tank})
    }
  }
  const spec={hash:data.hash,seed:jobs[0].seed,n,bench,players,conditions,limit:1500}
  return {spec,games,step}
}
export function ledger(){
  const totals={}
  function count(key,ticks){
    assert.ok(ticks.every(t=>Number.isSafeInteger(t)&&t>0&&t<=1500))
    totals[key]={jobs:ticks.length,ticks:ticks.reduce((s,t)=>s+t,0)}
  }
  for(const k of ['collection','survey','safety'])count(k,read(path(k)).map(v=>v.ticks))
  for(const k of ['screen','confirm','unseen']){
    const rows=read(path(k)).rows
    count(k,rows.flatMap(v=>Object.values(v.out).map(([,t])=>t)))
  }
  count('hidden',read(path('hidden')).results.map(([,t])=>t))
  return totals
}
