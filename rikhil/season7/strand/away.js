import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {summary,Halo,Plover} from '../plover/recipe.js'
import {actors,field} from './study.js'
import {trainingLines} from '../sundial/pressure.js'
export const cases={
  roster:{seed:1796200000,n:8,limit:2250,bench:field},
  challenge:{seed:1796210000,n:8,limit:2250,bench:trainingLines()}
}
export const {play,combine,config,path}=replica('strand',cases,{...actors,Halo,Plover})
if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['run','report'].includes(op)&&keys.length>1)
  if(op==='run')await play(id,keys)
  for(const mode of ['native','settled']){
    const {spec,games}=combine(id,mode,keys)
    console.log(id,mode)
    summary(spec,games,keys[0])
  }
}
