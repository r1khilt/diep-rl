// A 2 x 2 x 2 test on fresh starts. The three layers see the same
// observations in all arms. No class or delivery label reaches the bot.
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {rivals} from '../orrery/recipe.js'
import {opening} from '../wild/field.js'
import {entireField} from '../sextant/panel.js'
import {Windrose,panels as wind} from '../windrose/recipe.js'
import {Compass} from '../compassaim/bench.js'
import {Align} from '../gust/field.js'

const rudder=read('season7/rudder/local.json')
export const Rudder={...Windrose,rudder}
export const Navigation={...Compass,rudder}
export const Tailwind={...Align,rudder}
export const Forecast={...Compass,gust:Align.gust}
export const Sirocco={...Forecast,rudder}
export const Haven={...Sirocco,gust:{...Align.gust,keepMirror:true}}
export const HavenTiming={...Haven,compassAim:{...Compass.compassAim,keepHalf:true}}
export const Haven2={...HavenTiming,rudder:{...rudder,sampled:{keep:true}}}
export const arms={Windrose,Compass,Align,Forecast,Rudder,Navigation,Tailwind,Sirocco}
const comparison={Windrose,Rudder,Navigation,Tailwind,Sirocco}
const study=(seed,n,bench,players,conditions=Object.keys(modes),limit=1500)=>({seed,n,bench,players,conditions,limit})
const {Triplet,Twin,PentaShot,Factory}=entireField
const {Orrery,Orbitals,...otherMirrors}=wind.mirror.bench
const replacements=Object.fromEntries(Object.entries(entireField).map(([k,w])=>
  [k,w.build.tank===42?wind.mirror.bench.Facets:opening(w.build.tank,2)]))
export const panels={
  steady:study(1791400000,5,replacements,{Windrose,Haven2},['center','arena','open','physics','clean','half','sampled','near','far']),
  alternate:study(1791300000,5,replacements,{Windrose,Haven2},['jitter','loss','short','uneven','burst']),
  smoke:study(1790010000,1,{Triplet,PentaShot},arms,['center','burst'],650),
  quick:study(1790100000,4,{Triplet,Twin,PentaShot,Factory},arms,['center','open','half','burst','short','jitter','loss','uneven']),
  factorial:study(1790200000,12,rivals(['Triplet','Twin'],1798100000,5,true,entireField),arms),
  field:study(1790300000,7,entireField,comparison),
  rhythm:study(1790700000,10,rivals(['Triplet','Twin','PentaShot','MachineGun'],1798200000,4,true,entireField),
    {Windrose,Haven,HavenTiming,Haven2},['half','sampled','near','far']),
  general:study(1790800000,12,entireField,{Windrose,Haven2}),
  shift:study(1790900000,9,rivals(['Triplet','Twin','PentaShot','Auto5','Tank','MachineGun','Rocketeer','Gunner'],
    1798300000,4,false,entireField),{Windrose,Haven2}),
  hold:study(1790500000,16,otherMirrors,{Windrose,Sirocco,Haven},['jitter','loss','short','uneven','burst']),
  breadth:study(1790600000,10,entireField,{Windrose,Navigation,Haven}),
  shelter:study(1790400000,9,{Windrose,Orrery:wind.mirror.bench.Orrery,Orbit:wind.mirror.bench.Orbitals,PentaShot},
    {Windrose,Navigation,Sirocco,Haven},['jitter','loss','short','uneven','burst'])
}
if(import.meta.main)await experiment('sirocco',panels)
