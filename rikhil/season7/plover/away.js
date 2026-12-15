import assert from 'node:assert/strict'
import {rivals} from '../gust/recipe.js'
import {replica} from '../polar/replica.js'
import {initial,summary,Plover} from './recipe.js'
const targets=['Predator','Hunter']
export const cases={
  refine:{seed:1789120000,n:12,limit:2250,bench:rivals(targets,1789712000,12)},
  nativeprobe:{seed:1789100000,n:8,limit:2250,bench:rivals(targets,1789710000,4,true)},
  repeat:{seed:1789110000,n:24,limit:2250,bench:rivals(targets,1789711000,8)}
}
export const {play,combine,config,path}=replica('plover',cases,{...initial,Plover})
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
