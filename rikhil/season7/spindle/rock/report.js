import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {digest} from '../../matched.js'
import {design,load,best,Rapid5} from './run.js'
import {paired} from './stats.js'
export const groups=['screen','full','search','repeat','novel','stock','control','ablate']
export function summary(){
  assert.deepEqual(best(load('search')),load('local'))
  const out={pilot:digest(Rapid5),duels:0,ticks:0}
  for(const stage of groups){
    const {players,rows,stats}=load(stage)
    const d=design(stage)
    assert.deepEqual(d.tasks,rows.map(r=>r[0]))
    assert.deepEqual(players,d.players)
    assert.deepEqual(stats,players.slice(1).map((_,i)=>paired(rows,0,i+1)))
    const part=out[stage]={bench:digest(d.bench),duels:rows.length*players.length,ticks:0,stats}
    for(const [,games] of rows){
      assert.equal(games.length,players.length)
      for(const [r,t,a] of games){
        assert.ok([-1,0,1].includes(r)&&t>0&&t<=1500&&a>=0&&a<=t)
        part.ticks+=t
      }
    }
    out.duels+=part.duels
    out.ticks+=part.ticks
    if(stage==='ablate'){
      part.vsDefense=paired(rows,2,1)
      part.vsSearch=paired(rows,3,1)
    }
    if(['screen','full','search'].includes(stage))continue
    for(const field of ['enemy','mode']){
      part[field]={}
      for(const key of new Set(d.tasks.map(q=>q[field]))){
        part[field][key]=paired(rows.filter(r=>r[0][field]===key))
      }
    }
  }
  return out
}
if(import.meta.main){
  const out=summary()
  writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify(out))
  console.log(out.duels,out.ticks)
  for(const k of ['repeat','novel','stock','control','ablate'])console.log(k,out[k].stats[0])
}
