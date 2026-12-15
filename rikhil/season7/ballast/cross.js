// A gain against the same slower build need not improve on the original
// speed-seven pilot. Test both pilots on the same starts, builds and timing.
import {audit} from '../gust/archive.js'
import {config} from '../trim/data.js'
import {trained} from '../trim/study.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Haven2,arms} from '../sirocco/recipe.js'
import {player,allocation} from './recipe.js'

export function make(stage,level,pilot){
  const {arms:{DoubleQ:trim}}=audit(stage,trained(stage),'both',config)
  const base=level===7?pilot:player(allocation(level),{},pilot)
  return {...base,trim}
}
const {Windrose}=arms
const {trim}=make('trim',5,Windrose)
const Plain5=player(allocation(5)),Haven5=player(allocation(5),{},Haven2)
const players={Windrose,Haven2,Plain5,Haven5,Trim5:{...Plain5,trim},Hybrid5:{...Haven5,trim},Hybrid7:{...Haven2,trim}}
const select=['Tank','Triplet','Twin','PentaShot','Auto5','MachineGun','Gunner','Rocketeer','AutoGunner','OctoTank']
const {SpreadShot,...rest}=entireField
const test=(seed,n,bench,conditions)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  crossover:test(1787100000,4,rivals(select,1788270000,1,false,rest),['center','open','half','jitter','burst','loss']),
  transfer:{...test(1787200000,5,{...rest,SpreadShot:Windrose},['center','open','half','physics','jitter','loss','burst','sampled']),
    players:{Haven2,Haven5,Hybrid5:players.Hybrid5}}
}
if(import.meta.main)await experiment('ballast',panels)
