// Use a new schedule and new mutations for transfer. Compare native
// observations separately from the settled-camera diagnostic.
import assert from 'node:assert/strict'
import {replica} from '../polar/replica.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {School} from '../school/independent.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5} from '../sundial/speed.js'
import {players,High,Narrow} from './combined.js'
import {Plover,summary} from './recipe.js'
const classes=['Twin','Triplet','MachineGun','TwinFlank','FlankGuard','PentaShot','Hunter',
  'Predator','Rocketeer','Auto5','GunnerTrapper','Streamliner','Overlord','AutoGunner','Annihilator','Hybrid']
export const cases={
  course:{seed:1789600000,n:14,limit:2250,bench:{...rivals(classes,1789850000,3),School,Haven2}},
  all:{seed:1789610000,n:12,limit:2250,bench:{...entireField,SpreadShot:Haven2,Factory:School}},
  rivals:{seed:1789620000,n:18,limit:2250,bench:rivals(['Predator','Hunter'],1789860000,12)},
  deep:{seed:1789630000,n:24,limit:2250,bench:{...rivals(classes,1789870000,5),School,Haven2}}
}
export const {play,combine,config,path}=replica('plover',cases,{...players,High,Narrow,Plover,Haven2,Rapid5})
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
