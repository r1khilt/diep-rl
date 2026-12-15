import {target,rivals} from '../../weir/fit.js'
import {read,save} from '../../../season6/common.js'
import {run,best} from './train.js'
const {pilots,first}=read('season7/harbor/reef/screen.json')
const groups={sparse:['half','sampled','far','near'],lag:['burst','uneven','short','jitter']}
const configs={Keep:{keep:true}}
for(const k of new Set(['P3',...best(first).slice(0,3)])){
 const p=pilots[k]
 configs[k]={routes:{},early:{half:p,burst:p,uneven:p}}
}
const early={},stages={}
for(const [name,modes] of Object.entries(groups)){
 const seed=name==='lag'?2010600000:2010500000
 const scores=run(configs,seed,5,{...target,...rivals(2010700000,2)},modes)
 stages[name]=scores
 const k=best(scores)[0]
 if(scores[k].points>scores.Keep.points+.018){
   if(name==='lag')early.burst=early.uneven=pilots[k]
   else early.half=pilots[k]
 }
}
save('season7/harbor/reef/early.json',{early,stages,configs})
