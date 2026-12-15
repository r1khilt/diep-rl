import {lagoon,slower} from '../strand/playable.js'
import {deploy} from '../lumen/playable.js'
import {tune} from './index.js'
export const names=['Vega','VegaZero','VegaOne','VegaTwo','VegaStrand','VegaWide','VegaFull','VegaReserve','VegaStraight']
export function playable(name,read){
  if(!names.includes(name))throw Error('Unknown Vega deployment')
  const prior=()=>read('models/vortex.json')
  const slow=['VegaZero','VegaOne','VegaTwo'].indexOf(name)
  const pilot=name==='Vega'?deploy('Auriga',read):slow>=0?slower(prior(),slow):lagoon(prior(),read('season7/lagoon/local.json'),true)
  if(name==='VegaStraight')return tune(pilot,null,null,'linear')
  const pair=k=>({mode:'both',models:read('season7/kepler/'+k+'.json').entries.both.map(w=>w.state)})
  const choice=({VegaReserve:'reserve',VegaFull:'full',VegaWide:'wide'})[name]??'both'
  return tune(pilot,pair('fit'),pair('mixed'),choice)
}
