// Always rerun the reference, even on panel zero, so a simulator or
// policy implementation change cannot silently move the comparison.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {pool} from '../lee/panel.js'
import {build} from '../builds.js'
import {locked,path,schedule} from './field.js'
import {compact} from './run.js'
import {compare,expand,groups,restore,tally} from './report.js'

export function replication(id){
  assert.ok(Number.isInteger(id)&&id>=0&&id<=600,'Choose panel 0–600')
  const bank=locked()
  if(!id)return bank
  const {lock,...body}=bank.manifest
  body.seed=1904000000+10000*(id-1)
  return {...bank,manifest:{...body,parent:lock,lock:hash({...body,parent:lock})}}
}
export function assessment(bank,candidate,reference){
  const rows=expand(bank,candidate),tidal=expand(bank,reference)
  const scores=Object.fromEntries(Object.entries(groups).map(([key,f])=>
    [key,{candidate:tally(rows.filter(f)),Tidal:tally(tidal.filter(f))}]))
  const specialists=Object.fromEntries(bank.manifest.challenges.map(({name})=>
    [name,tally(rows.filter(r=>r.enemy===name&&groups.all(r)))]))
  return {scores,specialists,deltaVsTidal:compare(rows,tidal)}
}
export async function challenge(play,actor,id=0){
  const bank=replication(id),jobs=schedule(bank)
  assert.ok(!actor.booster,'Expected a camera policy')
  if(actor.build)build(actor.build.tank,actor.build.stats)
  let archive
  if(!id){
    const raw=read(path+'duels.json')
    restore(bank,raw)
    archive=raw.outcomes.Tidal
  }
  const results=await play({Tidal:bank.players.Tidal,candidate:actor},jobs)
  const candidate=compact(jobs,results.candidate)
  const reference=compact(jobs,results.Tidal)
  if(!id)assert.equal(hash(reference),hash(archive),'Tidal replay changed. Compare on a numbered panel.')
  return {panel:id,lock:bank.manifest.lock,seed:bank.manifest.seed,policy:hash(actor),candidate,reference,
    ...assessment(bank,candidate,reference)}
}
if(import.meta.main){
  const [file,panel='0']=process.argv.slice(2)
  assert.ok(file,'Expected a camera policy JSON path relative to rikhil/')
  const actor=read(file),id=Number(panel)
  const output=await pool(play=>challenge(play,actor,id))
  const tag='runs/s7/gauntlet-panel-'+id+'-'+output.policy.slice(0,16)+'.json'
  save(tag,output)
  console.table(Object.fromEntries(Object.entries(output.scores).map(([k,s])=>[k,s.candidate])))
  console.table(output.specialists)
  console.table(output.deltaVsTidal)
  console.log(tag)
}
