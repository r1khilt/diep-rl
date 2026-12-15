import {read,save} from '../../season6/common.js'
import {expand} from '../ripple/report.js'
import {summarizePanel} from '../breakwater/report.js'
import {interval} from '../stats.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {rivals} from './variants.js'
import {monitor} from './clock.js'

// Diagnose timing separately from outcomes. All policies retain Tidal's
// actions through tick 47. Reproduce that prefix for each paired start.
export function classify(data){
 const make=duelWorker(),profiles=[]
 for(const task of data.tasks){
   if(!['standard','physics'].includes(task.condition))throw Error('Expected centered start')
   const enemy=rivals[task.enemy]
   for(let i=0;i<data.n;i++){
     const seed=task.seed+i,p=options(seed,task.condition)
     const sim=make(p,'center',[rivals.Tidal.build,enemy.build])
     let [f,g]=sim.observe()
     const a=createAgent(rivals.Tidal,p.side),b=createAgent(enemy,p.side),watch=monitor()
     for(let t=0;t<48;t++){
       watch(f,t)
       ;[f,g]=sim.step([a(f),b(g)])
     }
     const c=watch(f,48)
     const key=!c.ready?'uncertain':c.nominal?'stock':c.period===17?'long':'shifted'
     profiles.push({seed,key,period:c.period,times:c.times,ready:c.ready,
       estimated:c.scale,actual:p.projectileSpeedScale??1})
   }
 }
 return profiles
}

export function byCalendar(data,profiles,id){
 const groups=[...new Set(profiles.map(p=>p.key))]
 const all=Object.entries(data.games).map(([k])=>[k,expand(data,k)])
 const category=new Map(profiles.map(p=>[p.seed,p.key]))
 if(category.size!==data.tasks.length*data.n)throw Error('Ambiguous profile schedule')
 return Object.fromEntries(groups.map(group=>{
   const subset=Object.fromEntries(all.map(([k,rows])=>[k,rows.filter(r=>category.get(r.seed)===group)]))
   const focus=subset[id]
   const score=Object.fromEntries(Object.entries(subset).map(([k,rows])=>[k,[1,-1,0].map(v=>rows.filter(g=>g.result===v).length)]))
   const delta=interval(focus,subset.Still,4000,data.tasks[0].seed)
   return [group,{score,delta}]
 }))
}

if(import.meta.main){
 const [name='adapt-confirm',id='Tune',mode]=process.argv.slice(2)
 if(!/^adapt-[\w.-]+$/.test(name))throw Error('Invalid output name')
 const data=read('runs/s7/'+name+'.json')
 const result=summarizePanel(data,id)
 for(const [k,r] of Object.entries(result)){
   console.log(k,r.scores,r.points)
   for(const [ref,d] of Object.entries(r.diff))console.log(ref,d.points)
 }
 if(mode==='profiles'){
   const p=classify(data)
   console.log(JSON.stringify(byCalendar(data,p,id)))
   save('runs/s7/'+name+'-profiles.json',p)
 }
}
