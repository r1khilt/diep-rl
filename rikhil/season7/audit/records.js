// Check saved scorecards against their game records. Never replay their
// seeds here, since this script only needs the evaluator output.
import assert from 'node:assert/strict'
import {read,count} from '../../season6/common.js'
import {build} from '../builds.js'
const primary=read('runs/s7/elite.json'),away=read('runs/s7/elite-away.json')
const spec=read('runs/s7/elite-in.json')
const awaySpec=read('runs/s7/elite-away-in.json')
for(const p of [...Object.values(spec.players),...Object.values(spec.bench),...Object.values(awaySpec.roster)]){
  if(p.build)build(p.build.tank,p.build.stats)
  assert.equal(p.brain?.explore,undefined)
}
const all=primary.rows.flatMap(r=>r.rows)
assert.equal(all.length,primary.usage.jobs)
assert.equal(count(all).ticks,primary.usage.ticks)
let doubles=0
for(const row of primary.rows){
  const summary=count(row.rows)
  for(const key of Object.keys(summary))assert.equal(row[key],summary[key])
  assert.equal(row.points,(summary.w+.5*summary.d)/summary.games)
  for(let i=0;i<row.rows.length;i++){
    const g=row.rows[i],alive=g.hp.map(v=>v>0)
    assert.equal(g.result,+alive[0]-alive[1])
    assert.equal(g.seat,i%2)
    assert.equal(g.seed,row.rows[i-i%2].seed)
    assert.equal(g.condition,row.m)
    if(alive.every(Boolean))assert.equal(g.ticks,primary.limit)
    if(!alive[0]&&!alive[1])doubles++
    assert.equal(g.timeout,alive.every(Boolean))
  }
}
console.log('primary:',all.length,'games',new Set(all.map(r=>r.seed)).size,'unique start seeds',doubles,'double KOs')
assert.equal(away.usage.jobs,away.rows.length)
assert.equal(away.usage.ticks,count(away.rows).ticks)
let previous
for(const [name,r] of Object.entries(away.results)){
  const rows=away.rows.filter(x=>x.id===name)
  const schedule=rows.map(({seed,mode,enemy,fast,delay,settle,side})=>[seed,mode,enemy,fast,delay,settle,side])
  if(previous)assert.deepEqual(schedule,previous)
  previous=schedule
  assert.equal(new Set(rows.map(x=>x.seed)).size,rows.length)
  const panel=rows.filter(x=>x.mode==='script')
  assert.deepEqual(count(panel),r.total)
  assert.deepEqual(count(rows.filter(x=>x.mode==='final')),r.head)
  for(const {tank,...record} of r.by)assert.deepEqual(count(panel.filter(x=>x.enemy===tank)),record)
  for(const key of ['w','d','l'])assert.equal(r[key],r.by.reduce((s,t)=>s+t[key]/t.games,0)/r.by.length)
  console.log(name,'script win class mean',r.w,'pooled',r.total.w/r.total.games,'head to head',r.head.w,r.head.l,r.head.d)
}
