import {controller,options} from './decision.js'
import {player} from './network.js'

export const equip=(pilot,motion,rule)=>({build:pilot.build,pilot,lyra:{motion,rule}})
export function createLyra({build,pilot,lyra},side,create){
  if(build?.tank!==42||build.stats?.join()!=='0,7,7,7,5,4,3,0'||pilot?.build?.tank!==42||
     pilot.build.stats?.join()!==build.stats.join()||pilot.lyra||!Number.isFinite(side)||side<=0||
     !lyra||Object.keys(lyra).sort().join()!=='motion,rule')throw Error('Invalid Lyra configuration')
  const {rule,motion}=lyra
  if(!rule||!motion||Object.keys(motion).sort().join()!=='mode,models'||
     motion.mode!=='both'||motion.models?.length!==2)throw Error('Invalid Lyra forecast')
  let choose
  if(Object.hasOwn(rule,'fixed')){
    if(Object.keys(rule).length!==1||!Number.isInteger(rule.fixed)||rule.fixed<0||rule.fixed>=options.length)
      throw Error('Invalid fixed Lyra action')
    choose=()=>rule.fixed
  }else{
    if(Object.keys(rule).some(k=>!['kind','nets','margin','risk'].includes(k)))throw Error('Unexpected Lyra rule')
    choose=player(rule)
  }
  return controller(create(pilot,side),side,motion,choose)
}
