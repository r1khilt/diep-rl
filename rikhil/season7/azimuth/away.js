import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {summary} from '../plover/recipe.js'
import {panels} from './recipe.js'

export const cases={
  trial:{seed:2007279000,n:6,bench:panels.first.bench,limit:2250},
  mirror:{seed:2007279200,n:8,bench:panels.evolved.bench,limit:2250},
  league:{seed:2007279500,n:4,bench:panels.competition.bench,limit:2250}
}
export const {play,combine,config,path}=replica('azimuth',cases,panels.motion.players)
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
