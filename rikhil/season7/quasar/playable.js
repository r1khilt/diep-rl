// The packaged networks and the frozen pilot are sufficient for play.
// Avoid importing any opponent tables or collection scripts here.
import {lagoon} from '../strand/playable.js'
import {equip,interval} from './index.js'

const variants={Quasar:'Monte',QuasarDouble:'Double',QuasarDeep:'Deep',QuasarFlat:'Flat',
  QuasarActor:'Actor',QuasarAdvantage:'Advantage'}
export const names=Object.freeze([...Object.keys(variants),'QuasarPress','QuasarNudge'])
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Quasar variant')
  const pilot=lagoon(read('models/vortex.json'),read('season7/lagoon/local.json'),true)
  if(id==='QuasarPress'||id==='QuasarNudge')return equip(pilot,{constant:id==='QuasarPress'?6:2})
  const key=variants[id],fits=read('season7/quasar/quasarsmall-fit.json').fits?.[key]
  const method=key==='Monte'?'mc':key==='Actor'||key==='Advantage'?'awr':'retrace'
  if(!Array.isArray(fits)||fits.length!==2||fits.some((fit,i)=>
    fit.stage!=='quasarsmall'||fit.seed!==1792760000+i||fit.method!==method||
    fit.net?.stride!==interval||fit.net.hidden!==32||
    fit.net.attention!==!['Flat','Advantage'].includes(key)||fit.net.recurrent!==fit.net.attention||
    fit.net.depth!==(key==='Deep')||!fit.net.weights||
    !Object.values(fit.net.weights).every(a=>Array.isArray(a)&&a.every(Number.isFinite))))
    throw Error('Incompatible Quasar export')
  return equip(pilot,{nets:fits.map(f=>f.net),stride:interval,margin:method==='awr'?.12:.045})
}
