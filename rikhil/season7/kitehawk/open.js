import {run,child,model,survey,train} from './run.js'
import {build} from '../builds.js'
export const wind=child('osprey/select').selected.osprey
export const gate=child('osprey/local')
export const refs={Early:survey.Early,Gate:gate,Wind:child('osprey/select').selected}
export const spread={...train,Solstice:model('solstice')}
export const make=(kitehawk={},digits='57777000')=>({build:build(52,[...digits].map(Number)),kitehawk})
const players={...refs}
for(const stats of ['57777000','67776000','77775000','76776000','75777000','47777010','37777020','27777030','77766000','67767000','66777000','57776010']){
 for(const [key,start] of Object.entries({Short:{until:12},Long:{until:56},Standard:{until:30},Near:{axis:'near',until:48}})){
  players[key+stats]=make({...wind,start,wind:{...wind.wind,start:start.until}},stats)
 }
}
if(import.meta.main)await run('open',players,1670000000,3,850,spread)
