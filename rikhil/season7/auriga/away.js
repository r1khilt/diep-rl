import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {summary} from '../plover/recipe.js'
import {actors,panels} from './recipe.js'
export const cases={
  field:{seed:1792200000,n:8,limit:2250,bench:panels.regular.bench},
  rivals:{seed:1792210000,n:8,limit:2250,bench:panels.league.bench},
  custom:{seed:1792220000,n:16,limit:2250,bench:panels.fan.bench},
  transfer:{seed:1792230000,n:8,limit:2250,bench:panels.changes.bench}
}
export const {play,combine,config,path}=replica('auriga',cases,actors)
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
