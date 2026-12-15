import {run} from './run.js'
export const stat=(m,b,h,r)=>({stats:[m,7,7,7,7,b,h,r]})
export const builds={Baseline:null,
 Swift:stat(5,0,0,0),Split:stat(3,1,1,0),Agile:stat(2,2,1,0),
 Brace:stat(1,2,2,0),Heavy:stat(0,5,0,0),Life:stat(0,0,5,0),
 Heal:stat(0,2,1,2),Grow:stat(0,1,1,3),Regen:stat(0,0,0,5),
 Dash:stat(3,0,0,2),Balance:stat(1,1,1,2)}
if(import.meta.main)await run('stats',builds,1590100000,3,1200)
