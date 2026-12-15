// Keep the primary simulator, historical league and sibling camera study separate.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {trials,conditions,Solstice} from './recipe.js'
import {main,parts} from '../polar/recipe.js'
import {analyze} from '../polar/report.js'
import {report as lens} from '../lens/compare.js'

export const common=['Polar','Facets','Solstice']
const metric=(a,b)=>estimate(a,b,true,1341100000)
function table(rows,keys){
  const result={}
  for(const [i,id] of keys.entries()){
    const matches=rows[id]
    result[id]={score:metric(matches)}
    for(const other of keys.slice(0,i))result[id][other]=metric(matches,rows[other])
  }
  return result
}
export function reconstruct(waves){
  assert.equal(waves.length,trials.length)
  const records=waves.map((q,i)=>check(trials[i],q))
  const matches=Object.fromEntries(common.map(key=>[key,records.flatMap(r=>r[key])]))
  const names=new Set(matches.Polar.map(g=>g.enemy))
  assert.equal(names.size,43)
  assert.equal(new Set(matches.Polar.map(g=>g.tank)).size,names.size)
  const stats={jobs:0,ticks:0}
  for(const {usage} of waves)for(const k of Object.keys(stats))stats[k]+=usage[k]
  const report={usage:stats,conditions:['all',...conditions],classes:names.size,rows:{}}
  for(const condition of report.conditions){
    const rows=Object.fromEntries(common.map(id=>[id,condition==='all'?matches[id]:matches[id].filter(g=>g.condition===condition)]))
    const total=table(rows,common)
    const byEnemy={}
    for(const name of names){
      byEnemy[name]=common.map(id=>{
        const samples=rows[id].filter(g=>g.enemy===name)
        const counts=[1,-1,0].map(result=>samples.filter(g=>g.result===result).length)
        assert.ok(samples.length&&samples.length%2===0)
        return counts
      })
    }
    report.rows[condition]={total,byEnemy}
  }
  // The motion-only control was scheduled for the first 14 rivals only.
  const arms=['Polar','Center','Solstice']
  const subset=Object.fromEntries(arms.map(id=>[id,records.slice(0,2).flatMap(q=>q[id])]))
  report.control=table(subset,arms)
  return report
}
export function loadPacket(tag){
  const path='runs/s7/'+tag
  // A failed polling request can leave a complete record labelled partial.
  // Only check() on the full planned schedule can qualify the packet.
  return read(path+(existsSync(file(path+'.json'))?'':'-partial')+'.json')
}
if(import.meta.main){
  const data=trials.map((s,i)=>loadPacket('solstice-test-'+i))
  const report=reconstruct(data)
  assert.equal(report.usage.jobs,35712)
  save('season7/solstice/primary.json',data)
  save('dashboard/s7-classes.json',report)
  save('models/solstice.json',Solstice)
  console.log('43 classes',report.usage,report.rows.all.total,'14 classes',report.control)
  const waves=parts(main).map((s,i)=>loadPacket('polar-wave-'+i))
  const polar=analyze(main,waves)
  save('season7/polar/paired.json',waves)
  const scaled=loadPacket('polar-lens')
  const comparison=lens(scaled)
  save('season7/lens/paired.json',scaled)
  console.log('Polar',polar.classes.delta,'Scaled lens',comparison.streams.opponents.delta)
}
