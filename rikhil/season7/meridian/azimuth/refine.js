import {Guard,tasks,run,peers} from './bench.js'
import {arms} from './gear.js'
import {options} from './fast.js'
import {equip} from './gear.js'
export const test={Guard:[Guard],Base:options.Base,Static:options.Static,Carry:equip({speed:7},{gain:0,carry:2}),Speed:arms.Speed,Spring:options.Spring}
if(import.meta.main)run('refine',tasks(2007010000,4),test,peers)
