import {save} from '../../season6/common.js'
import {variants,rivals,kits,heals} from './variants.js'
const [name='undertow-pilot',begin='975100000',size='pilot',family='mixed']=process.argv.slice(2)
const seed=+begin
const plans={
 smoke:{generations:1,population:4,starts:1,keep:2,recheck:1,test:1,limit:225,seconds:60},
 pilot:{generations:3,population:10,starts:2,keep:4,recheck:4,test:3,limit:1350,seconds:230},
 full:{generations:65,population:40,starts:10,keep:6,recheck:24,test:35,limit:1500,seconds:2900}
}
if(!/^undertow[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed%100000||seed<975100000||seed>=980000000||
 !Object.hasOwn(plans,size)||!['mixed','move','speed','safe'].includes(family))throw Error('Invalid Undertow recipe')
const ids=['Stone','Pool','Mist','Wake','Drop','Damp','Bait','Crash','Flood','Spark',...Object.keys(heals),...Object.keys(kits)]
const initial=[...new Set(ids)].map(k=>variants[k]).filter(q=>{
  if(family==='move')return q.build.stats.join()===rivals.Helm.build.stats.join()
  if(family==='speed')return q.build.stats[2]===7&&q.build.stats[3]===7
  return true
})
const panel=[['Tidal','standard'],['Tidal','arena'],['Tidal','open'],['Tidal','physics'],['Cover','standard'],['Duelist','standard']]
save('runs/s7/'+name+'-in.json',{seed,size,family,...plans[size],initial,panel,rivals,
  modes:['standard','standard','standard','standard','arena','open','physics'],
  enemies:family==='safe'?['Tidal','Tidal','Tidal','Cover','Duelist']:['Tidal'],
  loss:family==='safe'?1.7:1.12})
