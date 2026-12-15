import {rng} from '../../sim/engine.js'
import {save,read} from '../../season6/common.js'
import {models,trial,variants} from './run.js'
import {expand} from '../ripple/report.js'
import {defaults} from '../glint/policy.js'

const bounds={drive:[1,5],gap:[0,300],slide:[-2.8,2.8],hold:[0,1.5],turn:[12,75],avoid:[1,16],margin:[2,48]}
// Favor balanced scores across both target styles. Ties keep the incumbent.
export function rank(data){
 return Object.keys(data.games).map(id=>{
   const games=expand(data,id)
   const score=list=>list.reduce((sum,g)=>sum+(1+g.result)/2,0)/list.length
   const by=['Hunter','Predator'].map(name=>score(games.filter(g=>g.enemy===name)))
   return {id,score:score(games),by,fitness:.7*score(games)+.3*Math.min(...by)}
 }).sort((a,b)=>b.fitness-a.fitness)
}
export function sample(elite,size,random){
 const pop={incumbent:elite[0]}
 for(let i=1;i<size;i++){
   const p={steer:true}
   for(const [k,[a,b]] of Object.entries(bounds)){
     const values=elite.map(q=>q[k]??defaults[k])
     const mean=values.reduce((s,x)=>s+x,0)/values.length
     const sd=Math.max((b-a)*.12,Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/values.length))
     const z=Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
     p[k]=+Math.max(a,Math.min(b,mean+sd*z)).toFixed(k==='turn'?0:3)
   }
   pop['p'+i]=p
 }
 return pop
}
export async function train(){
 const random=rng(1480200000),rounds=[]
 let elite=[variants.pursuit,variants.dodge,variants.sweep]
 for(let i=0;i<4;i++){
   const pop=sample(elite,12,random)
   const data=await trial({seed:1480210000+10000*i,n:2,players:models(pop)})
   const ranking=rank(data)
   console.log('Round',i,ranking[0],pop[ranking[0].id])
   rounds.push({pop,data,ranking})
   save('runs/s7/haloaim-search.json',rounds)
   elite=ranking.slice(0,4).map(q=>pop[q.id])
 }
 return rounds
}
export async function select(rounds){
 const pop={pursuit:variants.pursuit,dodge:variants.dodge}
 for(const [i,q] of rounds.entries()){
   const p=q.pop[q.ranking[0].id]
   if(!Object.values(pop).some(x=>JSON.stringify(x)===JSON.stringify(p)))pop['round'+i]=p
 }
 const data=await trial({seed:1480300000,n:8,players:models(pop)})
 const ranking=rank(data)
 const selected=pop[ranking[0].id]
 console.log(ranking,selected)
 save('runs/s7/haloaim-selection.json',{pop,data,ranking,selected})
}
if(import.meta.main)await select(process.argv[2]==='select'?read('runs/s7/haloaim-search.json'):await train())
