import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Equinox,roster} from '../equinox/recipe.js'
import {opponents,conditions} from './recipe.js'
import {plan,run,check} from '../polar/bench.js'
import {compare} from '../polar/score.js'
import {digest} from '../matched.js'
import {opening} from '../wild/field.js'
import {legal} from '../builds.js'

// Four lower-tier classes lacked an evolved winner in the first wave.
// Use their fixed openings and Equinox itself for the Spread Shot mirror.
export const entireField={...roster,TripleShot:opening(3),QuadTank:opening(4),MachineGun:opening(7),
  Gunner:opening(20),SpreadShot:Equinox}
assert.deepEqual(Object.values(entireField).map(w=>w.build.tank).sort((a,b)=>a-b),legal.slice().sort((a,b)=>a-b))

export function panels({actors,out}){
  const players={Equinox}
  for(const [k,name] of [['family','Sextant'],['full','Recurrent']]){
    assert.equal(digest(actors[k]),out.evidence[k].hash)
    players[name]={...Equinox,sextant:actors[k]}
  }
  const paired=(seed,n,bench,modes=conditions)=>({seed,n,bench,players,conditions:modes,limit:1500})
  return {
    fresh:paired(1513000000,8,opponents(2,false,30)),
    counter:paired(1513100000,32,{AutoGunner:roster.AutoGunner,Outlier:read('season7/outlier/local.json')},
      ['center','physics','arena','open']),
    full:paired(1513200000,6,entireField)
  }
}
export function analyze(spec,result){
  const all=check(spec,result)
  const table={}
  for(const [a,b] of [['Sextant','Equinox'],['Recurrent','Equinox'],['Recurrent','Sextant']]){
    table[a+'Over'+b]=compare(all,b,a,spec.seed)
  }
  return table
}
if(import.meta.main){
  const [key,task]=process.argv.slice(2)
  const fit=read('runs/s7/sextant-pilot-frozen.json'),spec=panels(fit)[key]
  assert.ok(spec)
  const path='runs/s7/sextant-check-'+key
  if(task==='run'){
    console.log(key,plan(spec).length*3,'scheduled')
    save(path+'-in.json',spec)
    await run(spec,path+'.json')
  }
  const packet=read(path+'.json'),table=analyze(spec,packet)
  for(const [name,r] of Object.entries(table)){
    console.log(name,r.classes)
    for(const [k,q] of Object.entries(r.byClass))if(q.delta.mean)
      console.log(k,q.candidate.mean,q.reference.mean,q.delta.mean)
  }
  save(path+'-report.json',table)
}
