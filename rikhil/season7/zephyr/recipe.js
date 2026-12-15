// Test where, if anywhere, to use action-conditioned forecasts in Windrose.
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {players} from '../lodestar/recipe.js'
import {Windrose,panels as previous} from '../windrose/recipe.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
const {prismarc,...core}=Windrose
const {Lodestar}=players
export const Zephyr={...Windrose,lodestar:Lodestar.lodestar}
export const Marginal={...Windrose,lodestar:players.Marginal.lodestar}
export const Single={...core,lodestar:Lodestar.lodestar}
export const Swap={...Windrose,prismarc:{...prismarc,experts:{Orbit:Lodestar}}}
const all={Windrose,Zephyr,Marginal,Single,Swap}
const ordinary=['center','open','arena','physics']
const extras=['half','burst','short','uneven']
const mirrors=previous.mirror.bench
const study=(seed,n,bench,players=all,conditions=ordinary)=>({seed,n,limit:1500,players,bench,conditions})
const broad=['Triplet','Hunter','Sniper','Predator','Destroyer','Auto5','Gunner','Annihilator','Sprayer',
  'AutoGunner','Streamliner','Factory','Rocketeer','FlankGuard','Twin','Tank']
const trio={Windrose,Zephyr,Marginal}
export const panels={
  smoke:study(1730010000,1,{Equinox:mirrors.Equinox,Triplet:entireField.Triplet},all,['center','half']),
  field:study(1730100000,9,entireField,trio),
  variants:study(1730200000,8,rivals(broad,1738100000,3,false,entireField),trio),
  mirror:study(1730300000,15,mirrors),
  timing:study(1730400000,4,entireField,{Windrose,Zephyr},extras)
}
if(import.meta.main)await experiment('zephyr',panels)
