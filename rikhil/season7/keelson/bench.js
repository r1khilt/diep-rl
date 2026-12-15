import {read} from '../../season6/common.js'
import {build} from '../builds.js'
export const Vortex=read('models/vortex.json')
const Rapid5=read('models/rapid5.json'),Haven2=read('models/haven2.json')
const base=Rapid5.ballast.pilot
const Gyreregular=Vortex.pilot.ballast.pilot.prismarc.experts.Gyreregular
// Reassemble the Sundial pilot without loading any league fixtures.
const Sundial={...base,prismarc:{experts:{Gyreregular},rules:{gaps:'Keep',regular:'Gyreregular'}},
  auk:{...read('season7/auk/local.json'),volley:true}}
const Armor={build:build(42,[0,7,7,7,3,5,4,0]),ballast:{pilot:Sundial,lead:.28},trim:Rapid5.trim}
export const primary={Vortex,Rapid5,Armor,Haven2}

// Fresh regular-frame mirror rivals. Alter motion, equipment, and lead.
function variation(pilot,speed,lead,knobs){
  const orbit=pilot.prismarc.experts[pilot.prismarc.rules.regular]
  const guest={...orbit,breakwater:{...orbit.breakwater,...knobs}}
  const modified={...pilot,prismarc:{...pilot.prismarc,experts:{...pilot.prismarc.experts,Guest:guest},
    rules:{...pilot.prismarc.rules,regular:'Guest'}}}
  const b={4:[0,7,7,7,4,5,3,0],6:[0,7,7,7,6,3,3,0]}[speed]
  return {build:build(42,b),ballast:{pilot:modified,lead},trim:Rapid5.trim}
}
export const guests={
  Birch:variation(base,4,.33,{gap:360,slide:.86,drive:3.5,turn:52}),
  Pine:variation(Sundial,6,.2,{gap:430,danger:7,turn:33,slide:1.3}),
  Elm:variation(base,6,.6,{gap:410,turn:65,slide:1.9,attack:.4}),
  Fir:variation(Sundial,4,.1,{gap:540,drive:4.4,turn:27,hold:.48})
}
