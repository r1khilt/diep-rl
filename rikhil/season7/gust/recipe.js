import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {rivals as mutateRivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Windrose} from '../windrose/recipe.js'
import {schedule} from './shard.js'

export const rivals=(names,seed,n=1,original=false)=>mutateRivals(names,seed,n,original,entireField)
export const focus=['Streamliner','Auto5','Tank','Spike','Annihilator','Ranger',
  'Triplet','Twin','Hunter','Predator','Gunner','AutoGunner']
export const extra=['Destroyer','Hybrid','Rocketeer','Sprayer','OctoTank','Sniper']
export const transfer=['Booster','TripleTwin','FlankGuard','Smasher','Fighter','Overlord','Assassin','PentaShot']
const training=['burst','jitter','fog','storm']
const design=(seed,n,limit,bench,conditions,parts=1)=>({seed,n,limit,bench,conditions,parts})
export const stages={
  smoke:design(1720010000,1,490,rivals(focus.slice(0,6),1728000000,1),['center','burst','jitter']),
  pilot:design(1720100000,6,850,rivals(focus,1728100000,1,true),['burst','jitter']),
  train:design(1720300000,32,1150,rivals([...focus,...extra],1728200000,3,true),training,12),
  league:design(1721000000,96,1250,rivals([...focus,...extra],1728300000,7,true),training,48)
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,pilot:Windrose,group:4,stride:56,view:'silent',...stages[stage],...(['train','league'].includes(stage)?{exploreAnchor:true}:{})}
}
if(import.meta.main){
  for(const stage of process.argv.slice(2)){
    let scheduled=0
    for(let i=0;i<config(stage).parts;i++){
      const c=config(stage,i),task=schedule(c)
      save('runs/s7/gust-'+stage+'-'+i+'-in.json',c)
      scheduled+=task.length*c.group
    }
    console.log(stage,scheduled,'maximum simulations')
  }
}
