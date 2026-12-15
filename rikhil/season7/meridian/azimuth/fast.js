import {tasks,run,peers} from './bench.js'
import {actor} from '../../spindrift/index.js'
import {equip} from './gear.js'
export const fast=actor({speed:7})
export const options={Base:[fast],Static:equip({speed:7},{gain:0}),Reverse:equip({speed:7},{gain:-4}),Cautious:equip({speed:7},{gain:4,avoid:12,range:320,rest:55}),Dash:equip({speed:7,move:2}),Six:equip({speed:6}),Strike:equip({speed:7},{range:190,drive:3,avoid:6}),Spring:equip({speed:7,regen:2})}
if(import.meta.main)run('fast',tasks(2007000000,1),options,peers)
