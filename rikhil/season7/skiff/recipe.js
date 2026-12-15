import {read} from '../../season6/common.js'
import {training,unseen} from '../tiller/recipe.js'
import {bench as later} from '../tiller/transfer.js'
import {Variable} from '../sirocco/extension.js'
import {allocation,player} from '../ballast/recipe.js'
import {experiment} from '../polar/experiment.js'
import {actions} from './steer.js'
export const School=read('season7/school/local.json')
export const Pursuit=read('season7/school/pursuit.json')
export const Speed5=player(allocation(5),{},Variable)
export const Move1=player(allocation(5,1),{},Variable)
const {Factory,Formation,Quay,Scaled}=training
const {Kitehawk,Osprey}=later
export const bench={Factory,School,Kitehawk,Quay}
export const broader={...bench,Osprey,Scaled,Formation,Pursuit}
export const fresh={...unseen,...Object.fromEntries(Object.entries(later).filter(([id])=>!broader[id]))}
export const fixed=pilot=>Object.fromEntries(actions.map((id,constant)=>[id,
  constant?{...pilot,skiff:{constant}}:pilot]))
const modes=['center','arena','half','burst','physics','jitter']
const screen=(seed,n,pilot,conditions=modes)=>({seed,n,bench,players:fixed(pilot),conditions,limit:1250})
export const panels={
  smoke:screen(1980010000,1,Variable,['center','burst']),
  first:screen(1980020000,4,Variable),
  second:screen(1980030000,4,Speed5)
}
if(import.meta.main)await experiment('skiff',panels)
