import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {visible} from './signal.js'
import {vortex,schedule} from './game.js'
const long=['sampled','far']
let make
// Select the cohort before seeing any actions or outcomes. Admit a pair
// only when neither seat sees a Factory body on the initial camera.
export function cohort(roster,seed,n,filter=true){
 if(!filter)return schedule(roster,seed,n,long)
 const out=[]
 for(const condition of long)for(const enemy of Object.keys(roster)){
   const {condition:k,transport}=modes[condition]
   let admitted=0
   while(admitted<n){
     assert.ok(seed>=1795000000&&seed<1795500000)
     const p={...options(seed,k),inputTicks:transport.inputTicks}
     let hidden=true
     for(const seat of [0,1]){
       const builds=[vortex.build,roster[enemy].build]
       if(seat)builds.reverse()
       const sim=(make??=duelWorker())(p,'spread',builds)
       if(visible(sim.observe()[seat])){hidden=false;break}
     }
     if(hidden){
       for(const seat of [0,1])out.push({seed,seat,condition,enemy})
       admitted++
     }
     seed++
   }
 }
 return out
}
