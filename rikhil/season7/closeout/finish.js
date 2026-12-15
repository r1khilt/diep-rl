// Independent confirmation. Freeze the original two selected configurations.
// The exploratory hybrid changes its movement choice using own HUD health.
import {run} from './run.js'
import {variants} from './second.js'
export const finish={Baseline:null,Late:variants.Late,Turn:variants.Turn,
 Hybrid:{...variants.Late,safe:variants.Turn,cut:.5}}
if(import.meta.main)await run('finish',finish,1530300000,18,1500)
