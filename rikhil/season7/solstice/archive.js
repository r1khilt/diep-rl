import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {config,analyze} from '../polar/away.js'
import {away,Facets} from './recipe.js'
import {test} from './selection.js'

export const panels={Facets:test,Solstice:away,Polar:config}
export function summarize(packets){
  const starts=new Set()
  const results={}
  for(const [tag,spec] of Object.entries(panels)){
    const q=packets[tag]
    for(let seed=spec.seed;seed<spec.seed+spec.n*Object.keys(spec.bench).length;seed++){
      assert.ok(!starts.has(seed));starts.add(seed)
    }
    const [reference,candidate]=Object.keys(spec.players)
    assert.equal(candidate,tag)
    const report=analyze(q,spec)
    const item=results[tag]={reference,candidate,hash:q.hash,jobs:q.usage.jobs,starts:spec.n*Object.keys(spec.bench).length}
    for(const mode of ['native','settled']){
      const {classes,byEnemy}=report[mode]
      item[mode]={classes,byEnemy}
    }
  }
  return results
}
if(import.meta.main){
  const packets=Object.fromEntries(Object.keys(panels).map(tag=>[tag,read('runs/s7/'+tag.toLowerCase()+'-away.json')]))
  const reports=summarize(packets)
  save('models/facets.json',Facets)
  save('season7/solstice/paired.json',packets)
  save('dashboard/s7-cameras.json',reports)
  for(const [tag,q] of Object.entries(reports))console.log(tag,q.starts,q.native.classes.delta,q.settled.classes.delta)
}
