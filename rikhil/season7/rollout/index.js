// Legal decisions from the same packed camera features seen in training.
// There is no scenario label, trial time limit or opponent identifier.
import {predictor} from '../gust/index.js'
import {createBriar,stride,actions} from '../briar/index.js'

export const equip=(pilot,mode,policy=null)=>({build:pilot.build,pilot,rollout:{mode,policy}})
const models=['once','first','repeat','regular']
const fixed=['balance','safe','pressure','stretch','late','early']
export function select(mode,policy){
  if(!models.includes(mode)&&!fixed.includes(mode))throw Error('Invalid rollout mode')
  if(models.includes(mode)){
    if(!policy||policy.stride!==stride||policy.nets?.some(w=>w.stride!==stride)||
      Object.keys(policy).some(k=>!['nets','margin','stride'].includes(k)))
      throw Error('Invalid rollout ensemble')
    const predict=predictor(policy)
    let used=false
    return (x,t,i)=>{
      if(mode==='first'&&i>0||mode==='once'&&used)return 0
      const k=predict(x)
      if(mode==='regular'&&(x[23]!==10||!x[26]))return 0
      used||=k!==0
      return k
    }
  }
  if(policy!==null)throw Error('Expected a fixed response')
  const close=actions.indexOf('Close'),range=actions.indexOf('Range')
  const track=actions.indexOf('Track'),slip=actions.indexOf('Slip')
  return (x,t)=>{
    // Input 26 records a visible small circular shot after recognition
    // of a triangular trap. Input 23 is ten times the largest frame gap.
    if(!x[26])return mode==='safe'?0:track
    const steady=x[23]===10
    if(mode==='stretch')return range
    if(mode==='late')return t>=600?close:0
    if(mode==='early')return t<400?range:0
    if(!steady)return mode==='pressure'?slip:0
    return mode==='balance'?range:close
  }
}

export function createRollout({build,pilot,rollout},side,create){
  if(build?.tank!==42||!Array.isArray(build.stats)||build.stats.join()!=='0,7,7,7,2,6,4,0'||
    pilot?.build?.tank!==42||pilot.build.stats?.join()!==build.stats.join()||
    pilot.rollout||pilot.briar||pilot.fastZenith?.briar||
    !rollout||Object.keys(rollout).sort().join()!=='mode,policy')throw Error('Invalid rollout pilot')
  const choose=select(rollout.mode,rollout.policy)
  return createBriar({stride},side,create(pilot,side),build.stats,choose)
}
