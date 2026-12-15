import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
const local=k=>read('season7/weir/'+k+'.json')
const raw=k=>read('runs/s7/weir-'+k+'.json')
const sum=rows=>rows.reduce((s,g)=>({jobs:s.jobs+g.jobs,ticks:s.ticks+g.ticks}),{jobs:0,ticks:0})
const survey=raw('survey'),screen=raw(1930200000)
const initial=Object.fromEntries(Object.entries(Object.groupBy(survey,g=>g.enemy)).map(([k,gs])=>[k,summarize(gs)]))
const exploratory=Object.fromEntries(Object.entries(screen).map(([k,gs])=>[k,summarize(gs)]))
const tally=gs=>({jobs:gs.length,ticks:gs.reduce((s,g)=>s+g.ticks,0)})
const ledger={survey:tally(survey),screen:tally(Object.values(screen).flat()),pursuit:local('search').usage,
 tune:local('evade').usage,select:local('selection').usage,verify:local('verification').usage,
 audit:local('audit').usage,streams:local('audit').costUsage,
 opposition:local('challenge').train,challenge:local('challenge').usage}
const extra=['tidefit','tidecheck','probe','learn','confirm','learncost']
for(const k of extra){
 const {usage,costUsage}=local(k)
 ledger[k]=usage
 if(costUsage)ledger[k+'Streams']=costUsage
}
const cpu=Object.fromEntries(['tune','select','verify','audit','challenge',...extra].map(k=>[k,raw('cpu-'+k)]))
const measured=Object.values(cpu).reduce((s,t)=>s+t.userSeconds+t.systemSeconds,0)
const total=sum(Object.values(ledger))
save('season7/weir/ledger.json',{initial,exploratory,ledger,total,cpu,measured})
console.log(ledger,total,cpu,measured)
