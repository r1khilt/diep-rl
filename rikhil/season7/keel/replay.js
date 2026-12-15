import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {interval} from '../stats.js'
import {bastion,plan,stats,unpack} from './pool.js'
import * as probe from './probe.js'
import * as charge from './charge.js'
import * as gaps from './gaps.js'
import {load,shortlist,settings,winner,leaders} from './select.js'
import {tests,summarize} from './controls.js'
import {panels} from './confirm.js'
import {settings as repeat} from './repeat.js'

// Resample entire physical starts within mode. Check the 95% endpoints
// against the shared paired implementation before widening for two tests.
export function compare(a,b,seed){
  const delta=interval(b,a,4000,seed),groups=new Map()
  for(const [i,row] of a.entries()){
    for(const key of ['condition','enemy','seat','seed'])assert.equal(row[key],b[i][key])
    if(!groups.has(row.condition))groups.set(row.condition,new Map())
    const group=groups.get(row.condition)
    group.set(row.seed,(group.get(row.seed)??0)+(b[i].result-row.result)/2)
  }
  const changes={better:0,worse:0,tied:0}
  for(const [i,row] of a.entries()){
    const difference=b[i].result-row.result
    changes[difference>0?'better':difference<0?'worse':'tied']++
  }
  const values=[...groups.values()].map(g=>[...g.values()]),draw=rng(seed)
  const means=Array.from({length:4000},()=>{
    let sum=0
    for(const list of values)for(let j=0;j<list.length;j++)sum+=list[Math.floor(draw()*list.length)]
    return sum/a.length
  }).sort((x,y)=>x-y)
  assert.equal(delta.lo,means[100]);assert.equal(delta.hi,means[3899])
  return {Bastion:stats(a),Keel:stats(b),delta,changes,adjusted:[means[50],means[3949]]}
}
function restore(data,settings,configs){
  assert.deepEqual(data.settings,settings)
  assert.deepEqual(data.configs,configs)
  assert.deepEqual(Object.keys(data.results),Object.keys(configs))
  const jobs=plan(settings)
  return Object.fromEntries(Object.entries(data.results).map(([name,{records,summary}])=>{
    const games=unpack(jobs,records)
    assert.deepEqual(stats(games),summary)
    return [name,games]
  }))
}
export function replay(){
  const usage={jobs:0,ticks:0},search={},confirmation={},checks={}
  function add(q){usage.jobs+=q.games;usage.ticks+=q.ticks}
  const stages={probe,charge,gaps}
  for(const [key,p] of Object.entries(settings))stages[key]={settings:p,configs:shortlist(key)}
  for(const [key,spec] of Object.entries(stages)){
    const panel=load(key),games=restore(panel,spec.settings,spec.configs)
    const rows=Object.fromEntries(Object.entries(games).map(([name,rows])=>[name,stats(rows)]))
    for(const q of Object.values(rows))add(q)
    search[key]={leaders:leaders(panel).slice(0,3),rows}
  }
  const keel=winner(load('broken'))
  assert.deepEqual(keel,load('params'))
  assert.deepEqual(load('local'),{...bastion,keel})
  const fixed={...load('confirm'),repeat:load('repeat')}
  for(const [name,p] of Object.entries({...panels,repeat})){
    const games=restore(fixed[name],p,{Bastion:null,Keel:keel})
    const groups={All:()=>true}
    for(const enemy of p.enemies)groups[enemy]=r=>r.enemy===enemy
    for(const condition of p.conditions)groups[condition]=r=>r.condition===condition
    confirmation[name]=Object.fromEntries(Object.entries(groups).map(([key,filter])=>
      [key,compare(games.Bastion.filter(filter),games.Keel.filter(filter),p.seed)]))
    add(confirmation[name].All.Bastion);add(confirmation[name].All.Keel)
  }
  const controls=load('controls')
  for(const [key,spec] of Object.entries(tests)){
    for(const parent of key==='Factory'?['base','combined','agreement']:['base','combined']){
      const name=key+'-'+parent,{records,summary}=controls[name]
      assert.deepEqual(summarize(plan(spec),records),summary)
      checks[name]=summary;add(summary)
    }
  }
  return {usage,keel,search,confirmation,checks}
}
if(import.meta.main)console.log(JSON.stringify(replay(),null,2))
