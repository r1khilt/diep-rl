import {read} from '../../season6/common.js'
import {Flank} from './lock.js'
import {native} from './native.js'
export const Quay=read('season7/quay/balanced.json')
const clear={vertical:0,strafe:0,margin:9,anticipate:0,lead:.82,extra:0,turn:33,own:1}
const chase={...clear,gap:0,drive:4,chase:1.4,avoid:.25,orbit:.1}
const pass={...clear,gap:110,drive:2.5,chase:1,avoid:1.8,orbit:1.9}
const ring={...clear,gap:440,orbit:2.8,turn:60,margin:16,avoid:3}
const keep={...clear,gap:730,drive:2,orbit:1.8,turn:40,margin:32}
const configs={Chase:chase,Pass:pass,Ring:ring,Keep:keep,
  Near:{guard:260,priority:6},Guard:{guard:600,priority:6},Early:{guard:770,priority:15,gain:.55},
  Reach:{...keep,guard:680,gain:.52},Cover:{...ring,guard:330,priority:9},
  Block:{...pass,guard:220,gain:.66},Lane:{...chase,guard:390,gain:.77}}
export const choices=Object.fromEntries(Object.entries(configs).map(([id,box])=>[id,{...Flank,flank:{...Flank.flank,box}}]))
export const calibrated=Object.fromEntries(Object.entries({...configs,Only:{}}).map(([id,box])=>
  [id,{...Flank,flank:{...Flank.flank,box:{...box,calibrated:true}}}]))
if(import.meta.main){
  const measured=process.argv[2]==='measured'
  const result=await native({Flank,...(measured?calibrated:choices)},{Quay},measured?1030910000:1030800000,measured?10:7,1500)
  result.results.sort((a,b)=>b.stats.total.points-a.stats.total.points||b.stats.total.w-a.stats.total.w)
  for(const r of result.results)console.error(r.id,r.stats.total.w,r.stats.total.l,r.stats.total.d)
  console.log(JSON.stringify(result))
}
