import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {digest} from '../matched.js'
import {players,rosters} from './panel.js'

export const tests={
  pilot:[1150100000,7,['native'],Object.keys(players),'first'],
  native:[1150200000,96,['native'],['Squall','Snap','Lookout'],'first'],
  control:[1150300000,16,['native','sampled'],['Squall','Snap'],'controls']
}
export function schedule(name){
  const [seed,n,modes,,roster]=tests[name]
  const enemies=Object.keys(rosters[roster])
  return modes.flatMap((condition,m)=>Array.from({length:n*enemies.length*2},(_,i)=>({
    seed:seed+m*n+Math.floor(i/(2*enemies.length)),seat:i%2,enemy:enemies[(i>>1)%enemies.length],condition})))
}
export function estimates(name,rows){
  const group=(filter)=>Object.fromEntries(Object.entries(rows).map(([id,g])=>{
    const a=g.filter(filter),b=rows.Squall.filter(filter)
    return [id,{...summarize(a),score:interval(a),delta:interval(a,b),
      changed:a.filter((r,i)=>r.result!==b[i].result).length,lengths:a.filter((r,i)=>r.ticks!==b[i].ticks).length}]
  }))
  const out={all:group(()=>true)}
  for(const k of Object.keys(rosters[tests[name][4]]))out[k]=group(g=>g.enemy===k)
  return out
}
export function replay(name,compact){
  const plan=schedule(name),ids=tests[name][3],result={}
  let ticks=0
  for(const id of ids){
    assert.equal(compact.actors[id],digest(players[id]))
    assert.equal(compact.rows[id].length,plan.length)
    result[id]=plan.map((g,i)=>{
      const [result,t,timeout]=compact.rows[id][i]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(t)&&t>0&&t<=1500)
      assert.ok([0,1].includes(timeout)&&(!timeout||(!result&&t===1500)))
      ticks+=t
      return {...g,result,ticks:t,timeout:!!timeout}
    })
  }
  assert.equal(compact.usage.jobs,plan.length*ids.length)
  assert.equal(compact.usage.ticks,ticks)
  return result
}
export function archive(name,raw){
  const [seed,n,modes,ids,roster]=tests[name]
  assert.deepEqual([raw.seed,raw.n,raw.conditions,raw.ids,raw.enemies,raw.limit],
    [seed,n,modes,ids,Object.keys(rosters[roster]),1500])
  const rows={},actors={}
  for(const id of ids){
    assert.deepEqual(raw.variants[id],players[id])
    actors[id]=digest(players[id])
    rows[id]=raw.records[id].map(g=>[g.result,g.ticks,+g.timeout])
  }
  const compact={seed,n,modes,actors,rows,usage:raw.usage}
  const full=replay(name,compact)
  assert.deepEqual(full,raw.records)
  return {...compact,stats:estimates(name,full)}
}
if(import.meta.main){
  const records={}
  for(const name of Object.keys(tests))records[name]=archive(name,read('runs/s7/lookout-'+name+'.json'))
  save('season7/lookout/results.json',records)
}
