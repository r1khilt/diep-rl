import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {source} from './data.js'
import {digest} from '../matched.js'
import {compile,best,modes} from './network.js'
const hash=k=>createHash('sha256').update(readFileSync(file('runs/s7/sextant-'+k+'-data.json'))).digest('hex')
export function freeze(label){
  assert.ok(['pilot','scale'].includes(label))
  const pilot=label==='pilot',stage=pilot?'pilot':'dev'
  const p='runs/s7/sextant-'+label
  const q=read(p+'-fit.json')
  assert.equal(q.label,label)
  assert.deepEqual(q.modes,modes)
  assert.deepEqual(q.sha256,[hash(pilot?'pilot':'train'),hash(stage)])
  const data=source(stage)
  const dev=pilot?data.rows.filter(r=>r.rival.endsWith('V1')):data.rows
  assert.equal(dev.length,q.dev)
  const actors={},evidence={}
  for(const name of modes){
    const {trace,choices,score,...policy}=q.models[name]
    assert.equal(name,policy.mode)
    const forward=compile(policy),predictions=dev.map(r=>r.family?forward(r.history):null)
    const ids=predictions.map(v=>v?best(v):0)
    assert.deepEqual(ids,choices)
    let maxError=0
    for(const [j,i] of q.example.entries())for(const [k,v] of trace[j].entries())
      maxError=Math.max(maxError,Math.abs(v-predictions[i][k]))
    assert.ok(maxError<2e-6)
    const actual=dev.reduce((sum,r,i)=>sum+(1+r.outcomes[ids[i]][0])/2,0)/ids.length
    assert.equal(actual,score)
    actors[name]=policy
    evidence[name]={hash:digest(policy),maxError,score,trace}
    console.log(name,score,maxError)
  }
  // For equal scores prefer the earlier, simpler model in the fixed list.
  const selected=modes.reduce((a,b)=>evidence[b].score>evidence[a].score?b:a)
  const {models,...setup}=q
  const out={setup,selected,evidence,fixtures:q.example.map(i=>dev[i].history)}
  save(p+'-frozen.json',{out,actors})
  console.log('Selected on development',selected)
  return {actors,out}
}
if(import.meta.main)freeze(process.argv[2])
