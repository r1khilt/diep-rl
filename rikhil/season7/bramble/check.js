import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {modes8,play,pair,wild,enemies} from './games.js'
import {file} from './train.js'
import {estimate} from '../polar/score.js'

const heads=['Tri','Mega']
export function model(batch,strict=false){
 const cfg=Object.fromEntries(heads.map(id=>[id,read(file('select',id,batch)).config]))
 if(strict)cfg.strictTri=strict
 return cfg
}
const offset=strict=>strict==='release'?2:strict?1:0
const prefix=strict=>strict==='release'?'release-':strict?'strict-':''
export function schedule(batch,n){
 assert.ok(Number.isInteger(batch)&&batch>=0&&batch<80&&Number.isInteger(n)&&n>0&&n<=256)
 let seed=1558100000+batch*20000
 return heads.flatMap(id=>['','Strafe','Fast','Mutant'].flatMap(suffix=>modes8.flatMap(mode=>{
   const rows=Array.from({length:n},(_,i)=>pair(seed+i,id+suffix,mode)).flat()
   seed+=n
   return rows
 })))
}
export function run(batch,n,strict=false){
 const config=model(batch,strict),jobs=schedule(batch+offset(strict),n),rows=[]
 for(const job of jobs){
   const a=play(job,null),b=play(job,config)
   if(b.kind)assert.ok(job.enemy.startsWith(b.kind))
   rows.push([a,b])
   if(rows.length%(n*2)===0){
     const recent=rows.slice(-n*2)
     console.log(job.enemy,job.mode,...[0,1].map(k=>count(recent.map(r=>r[k])).w),recent.filter(r=>r[1].changes>0).length)
     save('runs/s7/bramble-validation-'+prefix(strict)+batch+'.json',{batch,n,config,rows})
   }
 }
}
function summary(rows){
 const groups=[0,1].map(i=>rows.map(r=>({...r[i],condition:r[i].mode,tank:enemies[r[i].enemy].build.tank})))
 const [eq,bramble]=groups
 return {base:count(eq),bramble:count(bramble),delta:estimate(bramble,eq,true,1559950000),
   activated:bramble.filter(g=>g.changes).length,detected:bramble.filter(g=>g.kind).length}
}
const total=rows=>rows.reduce((s,r)=>({games:s.games+r.games,ticks:s.ticks+r.ticks}),{games:0,ticks:0})
export function report(batch,strict=false){
 const {config,rows,n}=read('runs/s7/bramble-validation-'+prefix(strict)+batch+'.json')
 assert.deepEqual(config,model(batch,strict))
 const jobs=schedule(batch+offset(strict),n)
 assert.equal(rows.length,jobs.length)
 for(const [i,p] of rows.entries()){
   for(const {seed,seat,mode,enemy} of p)assert.deepEqual({seed,seat,mode,enemy},jobs[i])
   if(!p[1].changes)assert.deepEqual([p[1].result,p[1].ticks,p[1].hp],[p[0].result,p[0].ticks,p[0].hp])
 }
 const byClass={}
 const matched=rows.map(([a,b])=>[a.result,b.result,a.ticks,b.ticks,b.changes])
 const all=summary(rows)
 for(const id of heads){
   const subset=rows.filter(([a])=>a.enemy.startsWith(id))
   const search=read(file('train',id,batch)),selection=read(file('select',id,batch))
   byClass[id]={training:total(search.history.flat()),selection:total(selection.rows),
     screen:selection.rows.map(({p,...r})=>r),all:summary(subset),
     original:summary(subset.filter(([a])=>a.enemy===id)),
     variants:summary(subset.filter(([a])=>a.enemy!==id)),
     modes:Object.fromEntries(modes8.map(m=>[m,summary(subset.filter(([a])=>a.mode===m))]))}
 }
 const usage=total([all.base,all.bramble,...heads.flatMap(k=>[byClass[k].training,byClass[k].selection])])
 const out={batch,n,config,usage,all,byClass,matched}
 save('runs/s7/bramble-report-'+prefix(strict)+batch+'.json',out)
 console.log(usage,all)
 for(const id of heads)console.log(id,byClass[id].all,byClass[id].variants)
}
export function audit(batch,strict=false){
 const config=model(batch,strict),rows=[]
 let seed=1559800000
 for(const enemy of Object.keys(wild)){
   if(['34','35'].includes(enemy))continue
   for(const mode of ['short','burst','uneven'])for(const q of pair(seed++,enemy,mode)){
     const r=play(q,config)
     rows.push([enemy,mode,r.seed,r.seat,r.kind,r.changes,r.ticks])
   }
 }
 if(strict){
   let extraSeed=1559805000
   for(const enemy of ['31','32','33','44'])for(const mode of ['short','burst','uneven']){
     for(let i=0;i<8;i++,extraSeed++)for(const q of [...pair(extraSeed,enemy,mode),...(strict==='release'?pair(extraSeed+2000,enemy,mode):[])]){
       const r=play(q,config)
       rows.push([enemy,mode,r.seed,r.seat,r.kind,r.changes,r.ticks])
     }
   }
 }
 const out={games:rows.length,ticks:rows.reduce((s,r)=>s+r[6],0),flags:rows.filter(a=>a[4]),rows}
 save('runs/s7/bramble-audit-'+prefix(strict)+batch+'.json',out)
 console.log(out.games,out.ticks,out.flags)
}
if(import.meta.main){
 const [task,b,n]=process.argv.slice(2),strict=process.argv.includes('release')?'release':process.argv.includes('strict')
 assert.ok(['run','report','audit'].includes(task))
 if(task==='audit')audit(+b,strict)
 else if(task==='run')run(+b,+n,strict)
 else report(+b,strict)
}
