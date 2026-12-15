import {tasks,Guard,run,peers} from './bench.js'
import {motion} from './motion.js'
export const options={Follow:{gain:4},Apart:{gain:-4},Cut:{gain:5,drive:4,range:140,avoid:6},Hold:{gain:0},Skate:{gain:-3,slide:2.5,period:57},Brake:{gain:6,drive:3,range:325,avoid:13,trust:2}}
export const arms=Object.fromEntries(Object.entries(options).map(([k,p])=>[k,[Guard,(a,s)=>motion(a,s,p)]]))
if(import.meta.main)run('move',tasks(2007000000,1),arms,peers)
