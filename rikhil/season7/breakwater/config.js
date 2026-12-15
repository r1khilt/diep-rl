// Generate locally. All policy weights needed by the search are embedded.
import {save} from '../../season6/common.js'
import {variants,rivals} from './variants.js'
const [name='breakwater-pilot',begin='1021000000',size='pilot',family='mixed']=process.argv.slice(2)
const seed=+begin
const plans={
 smoke:{generations:1,candidates:4,starts:1,keep:2,recheck:1,test:1,limit:200,seconds:60},
 pilot:{generations:3,candidates:10,starts:2,keep:4,recheck:4,test:4,limit:1500,seconds:240},
 full:{generations:63,candidates:40,starts:10,keep:6,recheck:24,test:40,limit:1500,seconds:2900}
}
if(!/^breakwater-[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed%100000||seed<1021000000||seed>=1029000000||
 !Object.hasOwn(plans,size)||!['mixed','aim','sweep','safe','short','clear'].includes(family))throw Error('Invalid Breakwater recipe')
const first=['Safe','Shield','Sweep','Slip','Gate','Flare','Probe','Chase','Breakwater','Twist','Aim','Lead','Rush','Arc']
const initial=first.map(k=>variants[k]).filter(q=>q.breakwater&&q.breakwater.future!==0&&q.breakwater.aim!==0&&
 (family!=='aim'||q.breakwater.move===0)&&(family!=='sweep'||q.breakwater.move!==0)).map(q=>{
   if(!['clear','short'].includes(family))return q
   return {...q,breakwater:{...q.breakwater,future:family==='clear'?0:4}}
 })
const panel=[['Tidal','standard'],['Cover','standard'],['Tidal','arena'],['Tidal','open'],['Tidal','physics'],['Duelist','standard']]
save('runs/s7/'+name+'-in.json',{seed,size,family,...plans[size],initial,panel,
 rivals:Object.fromEntries(['Tidal','Cover','Duelist','Flow'].map(k=>[k,rivals[k]])),
 modes:['standard','standard','standard','standard','standard','arena','open','physics'],
 enemies:family==='safe'?['Tidal','Tidal','Cover','Duelist','Flow']:['Tidal','Tidal','Cover'],
 loss:family==='safe'?1.65:1.1})
