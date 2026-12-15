import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {estimate} from '../polar/score.js'
import {digest} from './fit.js'
import {ids,conditions,jobs} from './engine.js'

// Compact rows are in test schedule order. An inactive case has only
// one simulated result. Otherwise all three continuations were played.
export function verify(q){
  assert.equal(q.modelDigest,digest(q.model))
  assert.deepEqual(q.names,['Solstice','Coast','Polar','CompassAim'])
  assert.equal(q.model.weights.length,2)
  for(const w of q.model.weights)assert.ok(w.length===38&&w.every(Number.isFinite))
  const usage={games:0,ticks:0}
  for(const [key,n] of [['train',128],['dev',16],['test',32]]){
    const u=q[key]
    assert.deepEqual([u.phase,u.rep,u.parts,u.n,u.limit],[key,1,7,n,1500])
    assert.equal(new Set(u.shards).size,7)
    for(const d of u.shards)assert.match(d,/^[a-f0-9]{64}$/)
    const cases=jobs(key,1,n,0,1).length
    assert.ok(u.games>=cases&&u.games<=3*cases&&u.ticks>=u.games&&u.ticks<=1500*u.games)
    for(const name of ['games','ticks'])usage[name]+=u[name]
  }
  const tasks=jobs('test',1,32,0,1)
  assert.equal(q.matched.length,tasks.length)
  const cases=[[],[],[],[]],choices=[0,0,0]
  let actual=0
  for(const [j,[arm,...values]] of q.matched.entries()){
    const {id,mode,seat,seed}=tasks[j]
    assert.ok(Number.isInteger(arm)&&arm>=-1&&arm<=2)
    assert.ok(values.every(r=>[-1,0,1].includes(r)))
    assert.equal(values.length,arm===-1?1:3)
    actual+=values.length
    if(arm>=0)choices[arm]++
    for(const [k,rows] of cases.entries()){
      const result=values[arm<0?0:k===3?arm:k]
      rows.push({result,seed,seat,tank:id,condition:mode,enemy:types[id].name})
    }
  }
  assert.equal(actual,q.test.games)
  assert.deepEqual(choices,q.choices)
  assert.equal(q.inactive,tasks.length-choices.reduce((a,b)=>a+b,0))
  const seed=1499900001
  assert.deepEqual(cases.map(rows=>estimate(rows,null,true,seed)),q.scores)
  const audit=(take,stats)=>{
    const rows=cases.map(a=>a.filter(take))
    assert.equal(stats.games,rows[0].length)
    assert.deepEqual(rows.map(a=>a.reduce((s,r)=>s+(1+r.result)/2,0)),stats.points)
    assert.deepEqual(rows.slice(0,3).map(a=>estimate(rows[3],a,true,seed)),stats.deltas)
  }
  audit(()=>true,q.all)
  for(const key of conditions)audit(r=>r.condition===key,q.byMode[key])
  for(const id of ids)audit(r=>r.tank===id,q.byEnemy[types[id].name])
  for(const r of q.examples){
    const i=tasks.findIndex(v=>v.seed===r.seed&&v.seat===r.seat)
    assert.ok(i>=0)
    assert.equal(r.result,cases[3][i].result)
    assert.equal(r.arm??-1,q.matched[i][0])
  }
  return usage
}
if(import.meta.main){
  const out='season7/compassaim/replication.json'
  const exporting=process.argv[2]==='export'
  const q=read(exporting?'runs/s7/compassaim-eval-1.json':out)
  console.log(verify(q),q.scores.at(-1))
  if(exporting)save(out,q)
}
