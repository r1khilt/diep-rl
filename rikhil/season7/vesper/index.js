// A single late choice can replace the pilot's response for the rest of
// the duel. The underlying controller still replans from every new frame.
import {actions,stride,createBriar} from '../briar/index.js'
import {predict} from './policy.js'
export {actions,stride}
export const threshold=600

// Accumulate the observed lead-in. Prior decisions always ran the same
// pilot, so its one-hot action history is redundant at the first choice.
export function memory(){
  const slots=[0,2,3,7,8,12,17,20,21,25,28]
  const sums=new Float64Array(slots.length)
  let n=0
  return x=>{
    const data=x.slice()
    for(const [j,index] of slots.entries()){
      data[29+j]=n?Math.round(sums[j]/n):x[index]
      sums[j]+=x[index]
    }
    n++
    return data
  }
}
export function hand(key,x){
  const hp=x[2]/60,heat=x[3]/300,gap=x[23]/10
  if(key==='healthy')return hp>=.67&&heat<.12?2:0
  if(key==='camera')return gap>=2&&gap<=5?2:0
  if(key==='risk')return gap>1&&gap<=5&&hp>=.58&&heat<.08&&x[25]<60?2:0
  if(key==='clear')return hp>=.6&&x[25]<45&&x[12]>21?2:9
  throw Error('Unknown Vesper heuristic')
}
export function createVesper(cfg,side,base,stats,policy){
  if(cfg?.stride!==stride||stats?.join()!=='0,7,7,7,2,6,4,0'||
    Object.keys(cfg).some(k=>!['stride','constant','rule',...cfg.model?['model','margin','penalty','risk','budget']:[]].includes(k))||
    ['constant','rule','model'].filter(k=>cfg[k]!==undefined).length!==1||
    cfg.constant!==undefined&&(!Number.isSafeInteger(cfg.constant)||!actions[cfg.constant])||
    cfg.rule!==undefined&&!['healthy','camera','risk','clear'].includes(cfg.rule)||
    cfg.model!==undefined&&!cfg.model||!Number.isFinite(side)||side<=0)
    throw Error('Invalid Vesper configuration')
  const choose=policy??(cfg.model?predict(cfg):cfg.rule?x=>hand(cfg.rule,x):()=>cfg.constant)
  const prepare=memory()
  let choice,first=null
  const controller=createBriar({stride},side,base,stats,(x,t)=>{
    if(choice!==undefined)return choice
    const data=prepare(x)
    if(t<threshold||!x[26])return 0
    first=t
    choice=choose(data,t,0)
    if(!Number.isSafeInteger(choice)||!actions[choice])throw Error('Invalid Vesper choice')
    return choice
  })
  const sample=controller.sample
  controller.sample=()=>({first,choice,visits:Number(first!==null),changes:sample().changes})
  return controller
}
export const equip=(pilot,cfg)=>({build:pilot.build,pilot,vesper:{stride,...cfg}})
export function create({build,pilot,vesper},side,factory){
  if(build?.tank!==42||pilot?.build?.tank!==42||pilot.vesper||
    build.stats?.join()!==pilot.build.stats?.join())throw Error('Invalid Vesper pilot')
  return createVesper(vesper,side,factory(pilot,side),build.stats)
}
