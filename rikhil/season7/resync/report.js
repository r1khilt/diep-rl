import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {timing} from '../fairness/evidence.js'
import {profile} from '../transfer/stress.js'
import {initial,verify,Adaptive,Reset,Center} from './recipe.js'
import {players} from '../summit/recipe.js'
import {interval} from '../stats.js'
import {existsSync} from 'node:fs'
import {stress} from './model.js'
const {Sync,Summit}=players
export const confirm={...verify,players:{Sync,Summit,Reset,Center,Adaptive}}
export function score(run,spec,reference,proposal){
  const profiles=Object.fromEntries(Object.entries(spec.profiles).map(([k,v])=>[k,profile(v)]))
  assert.deepEqual(run.spec,{...spec,profiles})
  const output=timing(run)
  for(const [mode,block] of Object.entries(output.stats)){
    // Same seed drives both layouts and both seats for all opponents.
    const rows=key=>run.rows.filter(q=>q.id===key&&q.mode===mode).map(q=>({
      seed:q.seed,condition:mode,seat:q.seat,enemy:q.enemy+'/'+q.condition,result:q.result}))
    block.gain=interval(rows(proposal),rows(reference),4000,spec.seed)
    const old=run.rows.filter(q=>q.id===reference&&q.mode===mode)
    const current=run.rows.filter(q=>q.id===proposal&&q.mode===mode)
    const changed=current.filter((g,i)=>g.ticks!==old[i].ticks||g.result!==old[i].result||g.hp.some((h,k)=>h!==old[i].hp[k]))
    block.changed=changed.length
    block.rivals=[...new Set(changed.map(q=>q.enemy))]
    const {w,l,d}=block.panels.all[output.ids.indexOf(proposal)]
    console.log(mode,w,l,d,Math.round(1000*block.gain.mean)/10,block.changed)
  }
  return output
}
if(import.meta.main){
  const fetch=id=>read('runs/s7/transfer7-'+id+'.json')
  const screen=score(fetch('resync'),initial,'Summit','Reset')
  const held=score(fetch('resync-test'),confirm,'Summit','Adaptive')
  const combined=existsSync('runs/s7/transfer7-tempest.json')&&fetch('tempest')
  const total=stress.conditions.length*Object.keys(stress.profiles).length*Object.keys(stress.bench).length*stress.count*4
  const check=combined?.usage?.jobs===total?score(combined,stress,'Tidal','Tempest'):undefined
  save('season7/resync/results.json',{screen,held,check})
}
