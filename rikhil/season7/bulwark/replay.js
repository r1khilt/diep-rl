import assert from 'node:assert/strict'
import {spec,plan,bastion,aurora} from './pool.js'
import {evaluate,settings} from './confirm.js'
import {select,load} from './fit.js'
import {accept,createBulwark} from './index.js'
import {vision} from './vision.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {receiver} from '../transfer/stress.js'
import {guards,examine} from './guards.js'
import {rival} from '../bastion/roster.js'

// Check the actual dispatch on a subset of the fresh panel rather than
// assuming that two independently initialized parent games are switchable.
export function dispatch(simulator,weights,job){
  const {seed,condition,seat,limit,enemy}=job
  const opt={...options(seed,condition),inputTicks:2,viewTicks:0,jitterTicks:0}
  const order=a=>seat?a.toReversed():a,foe=rival[enemy]
  const sim=simulator(opt,'spread',order([weights.build,foe.build]))
  const base=createAgent(aurora,opt.side)
  const gated=createBulwark(weights,opt.side,base)
  const peers=order([gated,createAgent(foe,opt.side)]).map((bot,i)=>receiver(bot,seed,i,{inputTicks:2,stride:2}))
  let f=sim.observe(),state=sim.audit(),ticks=0
  const opening=vision(f[seat])
  while(ticks<limit&&state.every(q=>q.health>0)){
    f=sim.step(peers.map((p,i)=>p.sample(f[i],ticks)))
    ticks++
    state=sim.audit()
  }
  const hp=order(state.map(q=>q.health))
  return [opening,[Number(hp[0]>0)-Number(hp[1]>0),ticks,+hp.every(h=>h>0),...hp.map(h=>Math.round(h*1000))]]
}
export function replay(){
  const train=load('train'),choice=select(train),weights=load('local')
  assert.deepEqual(choice,load('selection'))
  assert.deepEqual(weights,{...bastion,bulwark:choice.tree})
  const {bastion:params,...base}=bastion
  assert.ok(params);assert.deepEqual(base,aurora)
  const confirmation=load('confirm'),results=evaluate(confirmation,choice.tree)
  assert.deepEqual(results,confirmation.results)
  assert.ok(spec.seed+spec.n<=settings.seed)
  const jobs=plan(settings),simulator=duelWorker(),checked={}
  const variants=guards(choice.tree)
  assert.deepEqual(variants,load('guards'))
  for(const [name,bulwark] of Object.entries(variants)){
    checked[name]=[]
    for(const mode of settings.conditions)for(const enemy of settings.enemies)
      for(const seat of [0,1])for(const keep of [true,false]){
        const i=jobs.findIndex((j,i)=>j.condition===mode&&j.enemy===enemy&&j.seat===seat&&
          accept(bulwark,confirmation.records[i][0])===keep)
        if(i===-1)continue
        const [x,a,b]=confirmation.records[i],actual=dispatch(simulator,{...weights,bulwark},jobs[i])
        assert.deepEqual(actual,[x,keep?b:a])
        checked[name].push(i)
      }
  }
  const alternatives=examine(confirmation,choice.tree)
  const rows=[...train.records,...confirmation.records]
  const usage={jobs:2*rows.length,ticks:rows.reduce((n,[,a,b])=>n+a[1]+b[1],0)}
  return {usage,checked,chosen:choice.chosen,tree:choice.tree,held:choice.held,results,alternatives}
}
if(import.meta.main)console.log(JSON.stringify(replay(),null,2))
