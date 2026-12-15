import {save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {compare} from './contrast.js'

export function timing(stage='dev'){
  const {spec}=compare(stage)
  const {Pilot,Rapid,Direct,ScalarDirect,ObjectsDirect,MemoryDirect}=spec.players
  const bench=spec.bench
  const feed=streams(Object.keys(bench).slice(0,4),2069100000,bench,Pilot,spec.conditions)
  return measure(feed,{Pilot,Rapid,ScalarDirect,ObjectsDirect,MemoryDirect,Direct},5)
}
if(import.meta.main){
  const cost=timing()
  save('season7/relay/cost.json',cost)
  console.log(cost.frames,Object.entries(cost.results).map(([k,v])=>[k,v.medianCPU,v.p95]))
}
