import {variants} from './second.js'
import {run} from './run.js'
import {learn,child,modes} from '../helixmove/diagnose.js'

export const fixed={Baseline:null,Turn:variants.Turn,Shift:{...variants.Turn,offset:8}}
if(import.meta.main){
 const stage=process.argv[2]??'confirm'
 if(stage==='confirm')await run(stage,fixed,1530200000,10,1500)
 else if(stage==='large')await run(stage,{...fixed,NoCover:{...variants.Turn,any:true},Late:variants.Late},1531000000,64,1500,
   {...learn,Orbitals:child('orbitals'),Breakwater:child('breakwater')},modes)
 else throw Error('Unknown stage')
}
