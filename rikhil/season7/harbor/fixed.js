// Constant cadence with delayed commands can defeat a frame-gap detector.
// Check this separately in the primary shape-rich duel environment.
import {stress} from '../transfer/stress.js'
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'

const seed=928200000,n=10
const field={Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
const check=process.argv[2]==='strict'
const pilots={Summit:read('models/summit.json'),Harbor:read(check?'season7/harbor/strict.json':'season7/harbor/local.json')}
const outcomes={},summary={}
for(const [mode,transport] of Object.entries({fixed:{inputTicks:2,viewTicks:2},view:{viewTicks:2}})){
  const rows={}
  for(const [name,pilot] of Object.entries(pilots)){
    rows[name]=[]
    for(let i=0;i<n;i++)for(const [enemy,rival] of Object.entries(field))for(const seat of [0,1]){
      const g=stress({seed:seed+i,seat,policies:[pilot,rival],condition:'danny',limit:1500,transport})
      rows[name].push({...g,enemy})
    }
  }
  summary[mode]={base:summarize(rows.Summit),candidate:summarize(rows.Harbor),delta:interval(rows.Harbor,rows.Summit)}
  if(check)summary[mode].changed=rows.Harbor.filter((r,i)=>{
    const b=rows.Summit[i]
    return r.result!==b.result||r.ticks!==b.ticks||r.hp[0]!==b.hp[0]||r.hp[1]!==b.hp[1]
  }).length
  outcomes[mode]=Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.map(r=>r.result)]))
}
console.log(JSON.stringify({seed,n,...(check?{variant:'strict'}:{}),field:Object.keys(field),summary,outcomes}))
