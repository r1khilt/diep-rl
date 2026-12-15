import {createLagoon} from '../lagoon/index.js'

// A saved Lagoon controller keeps its own immutable pilot and build.
// No roster, benchmark or configuration file is read at decision time.
export function createStrand(weights,side,create){
  const {lagoonPolicy:p,...base}=weights
  if(!base.arc||base.petrel||base.lagoon||base.build?.tank!==42||
     base.build.stats.join()!=='0,7,7,7,2,6,4,0'||!Number.isFinite(side)||side<=0||
     !p.box||!p.round||p.speed!==undefined)throw Error('Expected the Lagoon build and two response rules')
  for(const q of [p.round,p.box]){
    if(q.speed!==base.build.stats[4]||typeof q.fixed!=='boolean'||
       ![q.lead,q.push,q.range,q.rest].every(Number.isFinite)||
       q.lead<0||q.lead>2||q.push<0||q.push>2||q.range<=0||q.rest<0)
      throw Error('Invalid Lagoon rule')
  }
  return createLagoon(p,side,create(base,side))
}
