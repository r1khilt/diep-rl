import {run,train,scout,Linear} from './bench.js'
import {pilot} from './motion.js'
import {motion} from '../azimuth/motion.js'
import {build} from '../../builds.js'
export const gears={
 A:[0,7,7,7,7,2,1,2],Shield:[0,7,7,7,7,3,2,0],Health:[0,7,7,7,7,0,5,0],Armor:[0,7,7,7,7,5,0,0],
 Stout:[0,7,7,7,7,2,3,0],Step:[2,7,7,7,7,2,1,0],Lean:[1,7,7,7,7,2,2,0],Cure:[0,7,7,7,7,1,0,4]
}
export const swap=(raw,k)=>{
 const b=build(42,gears[k])
 return {...raw,build:b,pilot:{...raw.pilot,build:b}}
}
export const outfit=(k,params)=>[swap(Linear.pilot,k),(a,s)=>{
 const linear=motion(a,s,{speed:7,gain:0,carry:2})
 return params?pilot(linear,s,params):linear
}]
export const arms=Object.fromEntries(Object.keys(gears).slice(1).map(k=>[k,outfit(k)]))
if(import.meta.main)run('gear',scout,arms,train)
