import {load,run,file,game,schedule,hashes} from './games.js'
import {save} from '../../season6/common.js'
import {learning,unseen} from './panel.js'
import {score} from './stats.js'
import assert from 'node:assert/strict'
export function contrast(key,control){
 const {spec,rows}=load(key),extra=load(key+'Estrel')
 const bench=key==='leaders'?learning:unseen
 const players={Estrel:{estrel:true}}
 assert.deepEqual(extra.spec,{...spec,players})
 assert.deepEqual(spec.bench,hashes(bench))
 const all={...rows,...extra.rows}
 return score({spec,rows:{School:all[control],Fixed:rows.Fixed,Corona:rows.Corona}})
}
if(import.meta.main){
 for(const [key,bench] of [['leaders',learning],['transfer',unseen]]){
  const {spec}=load(key)
  run(key+'Estrel',{...spec,bench,players:{Estrel:{estrel:true}}})
  const summary={}
  for(const k of ['Estrel','Restored','Fixed'])summary[k]=contrast(key,k)
  save(file(key+'Contrasts'),summary)
  console.log(key,summary.Estrel.Corona.all)
 }
}
