import {run} from './run.js'
export const variants={Baseline:null,Close:{},Patient:{avoid:4,credit:.55,hold:.55,from:4,to:11},
 Early:{from:0,to:6,credit:.3,slide:-.5},Late:{from:8,to:15,credit:.2,slide:.7},
 Ebb:{any:true,from:0,to:6,radial:-1,slide:-.8},
 Kite:{free:true,any:true,radial:-1,slide:.15,hold:.1,gap:0},
 Turn:{from:3,to:12,radial:0,slide:-1,credit:.1},
 Drift:{from:3,to:12,radial:-1,slide:.7,credit:.1}}
if(import.meta.main)await run('second',variants,1530100000,3,1000)
