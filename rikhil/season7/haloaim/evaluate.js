import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {roster,modes} from '../facets/panel.js'
import {expand} from '../ripple/report.js'
import {interval} from '../stats.js'
import {target,baselines,halo,trial,variants} from './run.js'
import {createHash} from 'node:crypto'

export const dir='season7/haloaim/'
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function variations(){
 const bench={}
 for(const k of target){
   const {build,wild}=roster[k]
   bench[k+'Push']={build:{...build,stats:[5,7,7,7,7,0,0,0]},
     wild:{...wild,gap:370,vertical:0,strafe:0,turn:18,drive:3}}
   bench[k+'Wide']={build:{...build,stats:[7,5,7,7,7,0,0,0]},
     wild:{...wild,vertical:670,gap:790,spin:-1,strafe:2,lead:.8}}
 }
 return bench
}
export function plan(stage,p){
 const Halo=halo(p),{Facets}=baselines
 const paired={Halo,Facets}
 const full={Halo,...baselines}
 const variant=variations()
 const others=Object.keys(roster).filter(k=>!target.includes(k))
 const primary={conditions:modes,enemies:target,bench:roster}
 const off={conditions:['standard','open','burst'],enemies:others,bench:roster}
 const stress={conditions:['loss','jitter','sparse','uneven'],enemies:Object.keys(variant),bench:variant}
 const guarded=halo({...p,cadence:true})
 const schedules={
   guarded:{...primary,seed:1488000000,n:96,players:{...full,Halo:guarded}},
   varied:{...stress,seed:1488100000,n:48,players:{Halo:guarded,Facets}},
   other:{...off,conditions:modes,seed:1488200000,n:16,players:{Halo:guarded,Facets}},
   cadence:{...primary,seed:1487000000,n:16,players:{Halo:halo({...p,cadence:true}),Original:Halo,Facets}},
   confirm:{...primary,seed:1481000000,n:12,players:{...full,AimOnly:halo({}),Pursuit:halo(variants.pursuit)}},
   variation:{...stress,seed:1482000000,n:6,players:paired},
   off:{...off,seed:1483000000,n:2,players:paired},
   large:{...primary,seed:1484000000,n:96,players:full},
   broad:{...stress,seed:1485000000,n:48,players:paired},
   guard:{...off,conditions:modes,seed:1486000000,n:16,players:paired}
 }
 assert.ok(Object.hasOwn(schedules,stage))
 return schedules[stage]
}
export function report({stage,policy,data,hash}){
 const schedule=plan(stage,policy)
 assert.equal(digest(schedule),hash)
 const {players,n,conditions,enemies,seed}=schedule
 assert.deepEqual(Object.keys(data.games),Object.keys(players))
 assert.equal(data.n,n)
 assert.equal(data.limit,1500)
 assert.deepEqual(data.tasks,conditions.flatMap((condition,i)=>enemies.map((enemy,j)=>
   ({condition,enemy,seed:seed+(i*enemies.length+j)*n}))))
 assert.equal(data.usage.jobs,data.tasks.length*n*2*Object.keys(players).length)
 const records=Object.fromEntries(Object.keys(players).map(k=>[k,expand(data,k)
   .map(g=>({...g,condition:g.enemy+'/'+g.condition,mode:g.condition}))]))
 const result={}
 for(const group of ['all',...enemies,...conditions]){
   const subset=rows=>rows.filter(g=>group==='all'||g.enemy===group||g.mode===group)
   const candidate=subset(records.Halo)
   result[group]={}
   for(const [k,rows] of Object.entries(records)){
     const g=subset(rows)
     result[group][k]={wdl:[1,0,-1].map(x=>g.filter(a=>a.result===x).length),
       score:g.reduce((sum,a)=>sum+(1+a.result)/2,0)/g.length}
     if(k!=='Halo'&&(group==='all'||target.includes(group)))
       result[group][k].delta=interval(candidate,g,4000,seed)
   }
 }
 return result
}
if(import.meta.main){
 const [stage,file=dir+'fit.json']=process.argv.slice(2)
 const policy=read(file).selected,schedule=plan(stage,policy)
 const data=await trial(schedule)
 const record={stage,policy,data,hash:digest(schedule)}
 save('runs/s7/haloaim-'+stage+'.json',record)
 const summary=report(record)
 for(const k of ['all',...target])if(summary[k])console.log(k,summary[k])
}
