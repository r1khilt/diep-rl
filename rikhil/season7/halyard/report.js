import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {panels} from './recipe.js'

export function comparison(spec,packet){
  const games=check(spec,packet),summary={}
  for(const [key,g] of Object.entries(games)){
    const {base,delta,grid}=table(games.Depth,g,spec.seed)
    summary[key]={...base,compared:delta,changed:grid.flat().reduce((s,n,i)=>s+(i%4?n:0),0)}
  }
  return {summary,games:games.Depth.length,rivals:Object.keys(spec.bench).length,
    conditions:spec.conditions,hash:packet.hash}
}
export function data(keys){
  const get=k=>read('season7/halyard/'+k+'.json')
  const old=get('results'),dev={}
  const translate={gru:'GRU',skip:'Skip',uniform:'Uniform',depth:'Depth'}
  const latency=get('latency')
  const records={}
  for(const [k,title] of Object.entries(translate)){
    const {mean,w,l,d,delta,different}=old[k]
    dev[title]={mean,w,l,d,compared:delta,disagreed:different}
    records[title]=latency.records[k]
  }
  const tests={development:{summary:dev,games:dev.Depth.w+dev.Depth.l+dev.Depth.d,rivals:28,
    conditions:panels.main.conditions}}
  for(const id of keys){
    assert.ok(['main','shift','repeat'].includes(id))
    tests[id]=comparison(panels[id],get(id))
  }
  return {tests,latency:{...latency,records}}
}
if(import.meta.main){
  const q=data(process.argv.slice(2))
  for(const [id,test] of Object.entries(q.tests))for(const [k,v] of Object.entries(test.summary))
    console.log(id,k,[v.w,v.l,v.d].join('/'),...[v.mean,...['mean','lo','hi'].map(key=>v.compared[key])].map(x=>(x*100).toFixed(3)))
  save('dashboard/s7-halyard.json',q)
}
