// Polar inputs only. The deployment needs index.js and bearing.js;
// loading a deployed Ternion never loads this panel or any opponents.
import {trainingLines} from '../sundial/pressure.js'
import {entireField} from '../sextant/panel.js'
import {actor} from '../spindrift/index.js'
import {plan} from '../polar/bench.js'
import {Lumen,primary} from './setup.js'

export const Ternion={build:Lumen.build,pilot:Lumen,ternion:{fixed:8}}
const players={Lumen,Ternion}
const irregular=['short','jitter','loss','uneven','burst']
const modified=Object.fromEntries(Array.from({length:16},(_,j)=>['Counter'+j,actor({
  speed:j%3,move:Math.floor(j/3)%3,regen:j%2,lead:.09+.055*j,
  close:.1*(j%5),range:190+13*j,turn:((j%7)-3)*.23
})]))
const peers=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const panel=(seed,n,bench,conditions=irregular)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
 slow:panel(1797950000,48,primary),
 changed:panel(1797955000,24,modified),
 peers:panel(1797960000,28,peers),
 controls:panel(1797965000,8,entireField),
 stable:panel(1797970000,24,primary,['center','open','clean','sampled','near','lag5','thin'])
}
if(import.meta.main)for(const [key,spec] of Object.entries(panels)){
  const jobs=plan(spec)
  console.log(key,jobs.length*Object.keys(players).length,jobs[0].seed,jobs.at(-1).seed)
}
