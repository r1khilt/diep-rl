import {run,train,scout,Linear} from './bench.js'
import {pilot,rules} from './motion.js'
export const arm=(p,base=Linear)=>[base,(a,s)=>pilot(a,s,p)]
export const arms=Object.fromEntries(Object.keys(rules).map(k=>[k,arm({all:k})]))
if(import.meta.main)run('screen',scout,arms,train)
