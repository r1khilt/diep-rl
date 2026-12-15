import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {design,load,pick,Rapid5} from './run.js'
import {paired} from './stats.js'
export function summary(){
  assert.deepEqual(pick(load('screen')),load('local'))
  const out={pilot:digest(Rapid5),duels:0,ticks:0}
  for(const stage of ['screen','repeat','novel','opening','control']){
    const {arms,rows,stats}=load(stage)
    const designData=design(stage)
    assert.deepEqual(designData.tasks,rows.map(r=>r[0]))
    assert.deepEqual(arms,designData.arms)
    assert.deepEqual(stats,arms.slice(1).map((_,i)=>paired(rows,0,i+1)))
    const part=out[stage]={bench:digest(designData.bench),duels:rows.length*arms.length,ticks:0,stats}
    for(const [,games] of rows){
      assert.equal(games.length,arms.length)
      for(const [r,t,a] of games){
        assert.ok([-1,0,1].includes(r)&&t>0&&t<=1500&&a>=0&&a<=t)
        part.ticks+=t
      }
    }
    out.duels+=part.duels
    out.ticks+=part.ticks
    if(stage==='screen')continue
    part.enemy={}
    for(const key of Object.keys(designData.bench))part.enemy[key]=paired(rows.filter(r=>r[0].enemy===key))
  }
  return out
}
if(import.meta.main){
  const out=summary()
  writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify(out))
  console.log(out.duels,out.ticks)
  for(const k of ['repeat','novel','opening','control'])console.log(k,out[k].stats[0])
}
