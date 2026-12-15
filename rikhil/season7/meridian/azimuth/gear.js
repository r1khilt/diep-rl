import {tasks,run,peers} from './bench.js'
import {motion} from './motion.js'
import {actor} from '../../spindrift/index.js'
export const options={Zero:{speed:0},Sprint:{speed:1,move:3},Second:{speed:2,regen:3},Heal:{speed:0,regen:5},Glide:{speed:1,regen:2,move:1},Speed:{speed:7}}
export const equip=(p,m)=>[actor(p),(a,s)=>motion(a,s,{gain:4,...m,speed:p.speed})]
export const arms=Object.fromEntries(Object.entries(options).map(([k,p])=>[k,equip(p)]))
if(import.meta.main)run('gear',tasks(2007000000,1),arms,peers)
