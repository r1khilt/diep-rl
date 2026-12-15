// Only the baseline creates the camera streams. Every controller gets
// the same sequence of observations in each warmed, rotated timing run.
import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {actor,setup} from './study.js'
export function cost(stage='knot',rounds=5){
  const c=setup(stage,'dev')
  const models=Object.fromEntries(['Pilot','DoubleQ','Blind','Greedy'].map(k=>[k,actor(c,k)]))
  const rows=streams(['Plain0','Plain6','Windrose','Orrery'],1979050000,c.bench,c.pilot)
  return {stage,...measure(rows,models,rounds)}
}
if(import.meta.main){
  const stage=process.argv[2]??'knot',p=cost(stage)
  save('season7/knot/'+(stage==='knot'?'':stage+'-')+'cost.json',p)
  console.log(p.frames,p.results)
}
