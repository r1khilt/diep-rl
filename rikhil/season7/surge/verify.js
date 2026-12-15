import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {match,plan} from './trials.js'
import {decode} from './evolve.js'
import {interval} from '../stats.js'

const file=(stage,enemy,batch)=>'runs/s7/surge-'+stage+'-'+enemy+'-'+batch+'.json'
export function shortlist(q){
 assert.equal(q.history.length,q.gens)
 const winners=q.history.map(rows=>rows.slice(1).sort((a,b)=>b.score-a.score)[0].a)
 const mean=winners[0].map((_,i)=>winners.reduce((s,a)=>s+a[i],0)/winners.length)
 const distinct=new Set([mean,...winners.reverse()].map(a=>JSON.stringify(a)))
 return [null,...[...distinct].slice(0,5).map(s=>decode(JSON.parse(s)))]
}
const points=q=>q.w+.5*q.d
export function select(enemy,batch,n){
 assert.ok(n<=500)
 const q=read(file('breach',enemy,batch))
 const seed=1468810000+batch*2000+(enemy==='Auto'?0:1000)
 const jobs=Array.from({length:n},(_,i)=>plan(seed+i,1,enemy+(i%4===3?'Rush':''),['center','short','sampled','burst','half'][i%5])).flat()
 const rows=shortlist(q).map(p=>{
   const games=jobs.map(job=>match(job,p&&{[enemy]:p}))
   const record=count(games)
   console.log(enemy,record)
   return {p,...record,changed:games.filter(q=>q.changes).length}
 })
 const best=rows.slice(1).sort((a,b)=>points(b)-points(a))[0]
 const chosen=points(best)>points(rows[0])?best.p:null
 save(file('select',enemy,batch),{enemy,batch,n,seed,rows,chosen,challenger:best.p})
}
export function verify(enemy,batch,n){
 assert.ok(n<=500)
 const seed=1468900000+batch*26000+(enemy==='Auto'?0:13000)
 const q=read(file('select',enemy,batch))
 const config={[enemy]:q.challenger}
 const records=[],summary=[]
 for(const suffix of ['','Wide','Fast'])for(const mode of ['center','open','physics','short','sampled','burst','uneven','half']){
   const jobs=plan(seed+500*summary.length,n,enemy+suffix,mode)
   const polar=[],candidate=[]
   for(const job of jobs){
     const a=match(job,null),b=match(job,config)
     polar.push(a);candidate.push(b);records.push([a,b])
   }
   const row={enemy:enemy+suffix,mode,polar:count(polar),candidate:count(candidate),changed:candidate.filter(q=>q.changes).length}
   console.log(row.enemy,mode,points(row.polar),points(row.candidate),row.changed)
   summary.push(row)
   const control=records.map(r=>r[0]),surge=records.map(r=>r[1])
   save(file('verify',enemy,batch),{config,selected:!!q.chosen,n,summary,records,polar:count(control),candidate:count(surge),
     delta:interval(surge,control)})
 }
}
if(import.meta.main){
 const [stage,enemy,b,n]=process.argv.slice(2)
 assert.ok(['Auto','Gunner'].includes(enemy)&&Number.isInteger(+b)&&+b>=0&&+b<40)
 assert.ok(Number.isInteger(+n)&&+n>0&&['select','verify'].includes(stage))
 if(stage==='select')select(enemy,+b,+n)
 else verify(enemy,+b,+n)
}
