import {save,read} from '../../season6/common.js'
import {rank,rivals,target} from './fit.js'
import {race} from './screen.js'
import {options,summarize} from './tune.js'
const {final,model}=read('season7/weir/evade.json')
const keep={keep:true}
const players=options()
const config={evade:true}
const report={}
const domains={regular:['open','center','clean'],sampled:['sampled','half','far'],irregular:['burst','uneven','short','jitter']}
for(const [i,[k,modes]] of Object.entries(domains).entries()){
 const selected=Object.fromEntries(['Keep','Basic',...final.map(g=>g.name)].map(id=>[id,players[id]]))
 const seed=1934500000+10000*i
 const ranking=rank(race(selected,seed,6,modes,{...target,...rivals(seed+3000,5)}))
 report[k]=ranking
 const ref=ranking.find(g=>g.name==='Keep')
 const best=ranking[0]
 config[k]=best.points>ref.points+.016?players[best.name]:keep
 console.log(k,best.name,best.points,ref.points,config[k])
}
save('season7/weir/selection.json',{report,usage:summarize(Object.values(report))})
save('season7/weir/selected.json',config)
