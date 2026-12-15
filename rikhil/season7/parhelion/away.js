import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {summary} from '../plover/recipe.js'
import {panels,lineup} from './recipe.js'

export const cases={
  test:{seed:2029340000,n:2,bench:panels.first.bench,limit:1500},
  extended:{seed:2029341000,n:10,bench:panels.first.bench,limit:2250},
  mirror:{seed:2029342000,n:8,bench:panels.mirror.bench,limit:2250}
}
export const {play,combine,config,path}=replica('parhelion',cases,{...panels.first.players,...lineup})
if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['run','report'].includes(op)&&keys.length)
  if(op==='run')await play(id,keys)
  if(keys.length>=2)for(const mode of ['native','settled']){
    const {spec,games}=combine(id,mode,keys)
    console.log(id,mode)
    summary(spec,games,keys[0])
  }
}
