// Compare the same fixed build on the sibling simulator with both camera
// conventions. Each arm reuses the schedule and validates public start hashes.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {replica} from '../polar/replica.js'
import {summary} from '../plover/recipe.js'
import {actors,field,Strand} from '../strand/study.js'
import {source} from '../cohort/archive.js'
import {playable as aster} from '../aster/playable.js'
import {lineup} from './recipe.js'

const lines=source(4).bank.lines
const league=Object.fromEntries(lines.map(({id,actor})=>[id,actor]))
assert.equal(Object.keys(league).length,48)
const Corona=read('season7/corona/model.json')
const trial={Triplet:field.Triplet,GunnerTrapper:field.GunnerTrapper,AutoTrapper:field.AutoTrapper,
  School:field.Factory,Corona,Haven2:actors.Haven2,Vortex:actors.Vortex,Strand}
const duels={Haven2:actors.Haven2,Vortex:actors.Vortex,Strand,
  Press:lineup.HeliosPress,Monte:lineup.HeliosMonte,Five:lineup.HeliosFive}
export const cases={
  trial:{seed:2007900000,n:2,bench:trial,limit:1500},
  field:{seed:2007901000,n:6,bench:field,limit:2250},
  league:{seed:2007902000,n:6,bench:league,limit:2250},
  duel:{seed:2007903000,n:24,bench:duels,limit:3000}
}
const pilots={...actors,...lineup,AsterMap:aster('AsterMap',read),Aster:aster('AsterAim',read)}
export const {play,combine,config,path}=replica('helios',cases,pilots)
if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['run','report'].includes(op)&&keys.length>=1)
  if(op==='run')await play(id,keys)
  if(keys.length>=2)for(const mode of ['native','settled']){
    const {spec,games}=combine(id,mode,keys)
    console.log(id,mode)
    summary(spec,games,keys[0])
  }
}
