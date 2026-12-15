import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {summary} from '../plover/recipe.js'
import {field} from '../strand/study.js'
import {league,focus} from '../zenith/recipe.js'
import {lineup} from './recipe.js'

const affected={...Object.fromEntries(Object.entries(league).filter(([,p])=>p.build.tank===44)),
  ...Object.fromEntries(['GunnerTrapper','TriTrapper','Trapper','Overtrapper','AutoTrapper'].map(k=>[k,field[k]]))}
assert.equal(Object.keys(affected).length,10)
export const cases={
  trial:{seed:2009700000,n:4,bench:affected,limit:1500},
  replay:{seed:2009701000,n:24,bench:affected,limit:2250},
  lines:{seed:2009702000,n:8,bench:league,limit:2250}
}
export const {combine,play,config,path}=replica('juno',cases,{...focus,...lineup})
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
