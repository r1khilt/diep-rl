// Optional independent Polar panels. No result from these enters the local study.
import {plan} from '../../polar/bench.js'
import {trainingLines} from '../../sundial/pressure.js'
import {entireField} from '../../sextant/panel.js'
import {read} from '../../../season6/common.js'
import {peers,Guard} from './bench.js'
import {field} from './fields.js'
import {playable} from './playable.js'
const names=['Azimuth','AzimuthFour','AzimuthRaw','AzimuthStill','AzimuthLinear']
const all={Guard,...Object.fromEntries(names.map(k=>[k,playable(k,read)]))}
const {Azimuth,AzimuthFour}=all
const core={Guard,Azimuth,AzimuthFour}
const peersOnly=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const full=['center','open','arena','clean']
const panel=(seed,n,bench,players=core,conditions=full)=>({seed,n,bench,players,conditions,limit:1500})
export const panels={
 repeat:panel(2007200000,80,peers,all),
 general:panel(2007210000,40,field,all),
 lines:panel(2007220000,32,peersOnly),
 field:panel(2007230000,8,entireField),
 stress:panel(2007240000,20,peersOnly,core,['sampled','half','loss','short','burst'])
}
if(import.meta.main)for(const [id,spec] of Object.entries(panels)){
 const jobs=plan(spec)
 console.log(id,jobs.length*Object.keys(spec.players).length,jobs[0].seed,jobs.at(-1).seed)
}
