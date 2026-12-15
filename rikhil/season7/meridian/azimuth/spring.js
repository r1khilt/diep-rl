import {tasks,run,peers} from './bench.js'
import {actor} from '../../spindrift/index.js'
import {equip} from './gear.js'
export const gear={speed:7,regen:2}
export const arms={Raw:[actor(gear)],Still:equip(gear,{gain:0}),Linear:equip(gear,{gain:0,carry:2}),Reverse:equip(gear,{gain:-4}),One:equip({...gear,regen:1}),Three:equip({...gear,regen:3}),Four:equip({...gear,regen:4}),Five:equip({...gear,regen:5})}
if(import.meta.main)run('spring',tasks(2007010000,2),arms,peers)
