import {withPool} from '../../season4/pool.js'
import {actor,playPanel,Wild} from './arena.js'
const low={gap:435,lead:.48,turn:27,orbit:.9,margin:15,avoid:3,chase:.8,wall:2}
const pressure={...low,gap:245,orbit:1.1,margin:21,avoid:4,drive:2.6}
const control={...Wild.wild,wall:3,center:.5}
const chase={...Wild.wild,wall:4,center:1,orbit:.3,turn:75,gap:425,margin:12,avoid:2}
const policies={
  base:{},nudge:{edge:.65},snap:{edge:1,lead:.2,stack:1.07},lead:{lead:.86},still:{lead:0},
  narrow:{lead:.81,stack:.88},wide:{lead:.4,stack:1.14},fan:{lead:.6,fan:33},
  span:{lead:.43,fan:-32},low:{motion:low},press:{motion:pressure},control:{motion:control},
  chase:{motion:chase,lead:.20,stack:1.04},shift:{motion:control,lead:.16,edge:.45},
  clamp:{motion:control,lead:.65,stack:1.04,edge:.9},cut:{motion:pressure,lead:.21,stack:.91,edge:.65}
}
await withPool(async(play,usage)=>{
  const agents=Object.fromEntries(Object.entries(policies).map(([k,p])=>[k,actor(p)]))
  const {summary}=await playPanel(play,agents,1210300000,4,920,['Squall'])
  console.log(JSON.stringify({...summary,policies,usage}))
},3)
