import {references,hold,fresh} from './field.js'
import {pick,freeze} from './response.js'
import {file,load,run} from './run.js'
import {save} from '../../season6/common.js'
import {score} from './score.js'
import assert from 'node:assert/strict'
export function evaluation(){
 const a=load('first'),b=load('screen'),c=load('league')
 const policy=freeze(a,b,c)
 assert.deepEqual(policy,load('policy'))
 const {players}=pick(a,b)
 return {policy,panels:{
  peers:[players,references,2070040000,hold,4],
  variants:[players,fresh,2070050000,hold,2]
 }}
}
if(import.meta.main){
 const {policy,panels}=evaluation()
 for(const [key,args] of Object.entries(panels)){
  const packet=run(key,...args)
  const report=score(packet,policy,key==='peers'?2070100000:2070200000)
  save(file(key+'-report'),report)
  for(const [id,s] of Object.entries(report.arms))console.log(id,s.mean,s.worst,s.first,s.second)
 }
}
