// A fixed build and a single observation stream. Each optional correction
// runs on the same public camera frames as the pilot it wraps.
import {createUndertow} from '../undertow2/index.js'
import {wrap} from '../spindrift/playable.js'

const original='0,7,7,7,5,4,3,0'
export function compose(pilot,echo='neural',evade=true){
  if(pilot?.auriga||pilot?.build?.tank!==42||pilot.build.stats.join()!==original||
     !(pilot.arc||pilot.petrel==='Early'&&pilot.pilot?.arc)||
     !['none','linear','neural'].includes(echo)||typeof evade!=='boolean'||!evade&&echo==='none')
    throw Error('Expected a speed-five pilot and one or more Auriga corrections')
  return {build:pilot.build,pilot,auriga:{echo,evade}}
}
export function createAuriga({build,pilot,auriga},side,create){
  if(!Number.isFinite(side)||side<=0||build?.tank!==42||build.stats.join()!==original||
     !auriga||Object.keys(auriga).sort().join()!=='echo,evade'||
     typeof auriga.echo!=='string'||typeof auriga.evade!=='boolean')
    throw Error('Invalid Auriga checkpoint')
  const {echo,evade}=auriga
  compose(pilot,echo,evade)
  const base=create(pilot,side)
  const aim=echo==='none'?base:createUndertow({aim:true,linear:echo==='linear'},side,base)
  return evade?wrap({response:true,evade:{}},side,aim):aim
}
