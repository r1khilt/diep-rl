import {read} from '../../season6/common.js'
import {job,opponents,hp} from '../league.js'
import {rng} from '../../sim/engine.js'

// Draw opponents and roles independently of all network and optimizer RNGs.
export function schedule(spec){
  const load=id=>typeof id!=='string'?id:opponents[id]??read('models/'+id+'.json')
  const pilot=load(spec.pilot)
  if(spec.breaker)pilot.striker={...pilot.striker,breaker:{}}
  const rivals=spec.rivals.map(load)
  const {batch,seed,limit,modes}=spec
  if(!Number.isInteger(batch)||batch<2||batch%2)throw RangeError('Expected even batch')
  return {pilot,draw(update,memory){
    const jobs=[],scales=[]
    for(let i=0;i<batch/2;i++){
      const start=seed+update*batch/2+i,random=rng(start^0x357082ab)
      const rival=rivals[Math.floor(random()*rivals.length)],mode=modes[Math.floor(random()*modes.length)]
      for(const seat of [0,1]){
        const actor={...pilot,memory:{...memory,explore:Math.floor(random()*4294967296)}}
        jobs.push(job(actor,rival,start,seat,mode,limit))
        scales.push([hp(pilot),hp(rival)])
      }
    }
    return {jobs,scales}
  }}
}
