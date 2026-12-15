import {run} from './run.js'
import {target,rivals} from '../weir/fit.js'
import {save,read} from '../../season6/common.js'
import {support} from './gate.js'
const candidates=[]
for(const margin of [-.05,.05,.15,.25])for(const releases of [3,6,12]){
 const model={support:true,margin,releases}
 const counts={}
 for(const mode of ['burst','heavy','reduced','jitter','uneven','loss']){
   const rows=read('season7/tidepool/train-'+mode+'.json')
   counts[mode]=rows.filter(([a])=>a.samples.some(([, ...v])=>support(model,v))).length
 }
 candidates.push({model,counts})
}
const chosen=candidates.filter(({counts:c})=>c.burst>=65&&c.heavy===0&&c.reduced===0).at(-1)
console.log(candidates,chosen)
if(!chosen)throw Error('No calibration point')
const {model}=chosen
save('season7/tidepool/support.json',{candidates,model})
const arms={Variable:{},Reef:{force:true},Tidepool:{model}}
run('support-burst',2055000000,24,{...target,...rivals(2055100000,7)},['burst'],arms)
run('support-other',2056000000,7,rivals(2056100000,5),['heavy','reduced','jitter','uneven','loss','longBurst'],arms)
run('support-shift',2057000000,7,rivals(2057100000,5),['slowIn','hard','split','fastIn','offsetLoss','soft'],arms)
