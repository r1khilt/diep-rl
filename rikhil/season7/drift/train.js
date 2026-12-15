// All entrants within a round receive exactly the same starts in both seats.
// Selection and rechecks use disjoint seeds. A third block changes opponents.
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {summarize} from '../league.js'
import {compact} from '../ripple/report.js'
import {withGames,schedule} from './games.js'
import {defaults,mirror} from './index.js'

const [tag='drift-pilot',file='runs/s7/'+tag+'-in.json']=process.argv.slice(2)
const c=read(file)
const {seed,rounds,count,starts,keep,recheck,test,limit,Beacon,roster,family}=c
const hold=seed+50000,holdEnd=hold+test*c.panel.length
if(!/^drift-[\w-]+$/.test(tag)||![seed,rounds,count,starts,keep,recheck,test,limit].every(n=>n>0&&Number.isInteger(n))||
 seed%100000||seed<1231000000||seed>=1239000000||holdEnd>seed+100000||rounds*(starts+recheck)>50000||keep>count)
 throw Error('Invalid Drift search')
const rand=rng(seed),pick=a=>a[Math.floor(rand()*a.length)]
const delta=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
const ranges={gap:[0,440,65],drive:[.5,5,.8],orbit:[0,4,.65],turn:[12,110,15],lock:[0,3,.65],bias:[0,1,.25],
 guard:[6,100,14],lead:[0,1.4,.23],extra:[-4,3,.8],self:[-.2,1.6,.3],stack:[.75,1.25,.06],
 center:[.5,3,.4],sharp:[.3,3,.45],blend:[0,1.5,.3],spin:[1,20,3],queue:[0,1.25,.25],danger:[0,10,1.8],margin:[6,40,6]}
const motion=['gap','drive','orbit','turn','lock']
const enforce=d=>({...Beacon,drift:{stream:family==='fan'?false:d.stream??{},fan:family==='stream'?false:d.fan??{}}})
const initial=c.initial.map(enforce)
const arms=family==='mixed'?['fan','stream']:[family]
function mutate(a,b,scale){
 const id=pick(arms),base=id==='fan'?mirror:defaults
 const p={...base,...a.drift[id]}
 if(rand()<.1)p.move=1-p.move
 const keys=Object.keys(ranges).filter(k=>(p.move||!motion.includes(k))&&(id==='stream'||!['bias','guard'].includes(k)))
 for(let j=0,n=3+Math.floor(rand()*7);j<n;j++){
   const k=pick(keys),[lo,hi,sd]=ranges[k]
   const x=rand()<.18?b.drift[id][k]??base[k]:p[k]+delta()*scale*sd
   const y=Math.max(lo,Math.min(hi,x))
   p[k]=['turn','spin','guard'].includes(k)?Math.round(y):y
 }
 return enforce({...a.drift,[id]:p})
}
let next=seed,elite=initial
const history=[],stop=()=>existsSync('runs/s7/STOP')
function batch(n){
 const pool=c.enemies.flatMap(enemy=>c.modes.map(condition=>({enemy,condition})))
 const list=[]
 while(list.length<n){
   const choices=pool.slice()
   while(choices.length&&list.length<n){
     const q=pick(choices)
     choices.splice(choices.indexOf(q),1)
     list.push({...q,seed:next++})
   }
 }
 return schedule(list,1)
}
await withGames(roster,async(play,usage)=>{
 const checkpoint=(phase,more={})=>save('runs/s7/'+tag+'.json',{phase,seed,hold,holdEnd,next,family,history,usage,best:elite[0],...more})
 async function rank(players,n){
   const groups=await play(players,batch(n),limit)
   return groups.map((games,i)=>{
     const {w,l,d}=summarize(games)
     return {policy:players[i],w,l,d,utility:w-1.1*l}
   }).sort((a,b)=>b.utility-a.utility)
 }
 for(let j=0;j<rounds;j++){
   if(stop())return
   const pool=elite.slice(0,count)
   while(pool.length<count)pool.push(mutate(pick(rand()<.17?initial:elite),pick(elite),(.6+rand())*(1-.55*j/rounds)))
   const first=await rank(pool,starts)
   if(stop())return
   const finalists=first.slice(0,keep).map(q=>q.policy)
   if(j&&!finalists.includes(elite[0]))finalists[keep-1]=elite[0]
   const sorted=await rank(finalists,recheck)
   elite=sorted.slice(0,Math.ceil(keep/2)).map(q=>q.policy)
   const {w,l,d}=sorted[0]
   history.push({w,l,d,drift:elite[0].drift})
   checkpoint('training')
   console.log(j+1,usage.jobs,usage.ticks,w,l,d)
   if(usage.ms>1000*c.seconds)break
 }
 const best=elite[0]
 const fixed=Object.fromEntries(Object.entries(best.drift).map(([k,v])=>[k,v===false?false:{...v,fixed:5}]))
 const tasks=c.panel.map(([condition,enemy],i)=>({condition,enemy,seed:hold+test*i}))
 const records={}
 for(const [id,player] of Object.entries({Beacon,Fixed:{...Beacon,drift:fixed},Trained:best})){
   if(stop())return
   const [rows]=await play([player],schedule(tasks,test),limit)
   records[id]=rows
   const {w,l,d}=summarize(rows)
   console.log(id,w,l,d)
   checkpoint(id==='Trained'?'complete':'evaluation',{evaluation:compact({n:test,tasks,records,usage})})
 }
})
