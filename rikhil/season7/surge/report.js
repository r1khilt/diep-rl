import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {interval} from '../stats.js'
const total=rows=>rows.reduce((a,r)=>({games:a.games+r.games,ticks:a.ticks+r.ticks}),{games:0,ticks:0})
function aggregate(records){
 const control=records.map(r=>r[0]),candidate=records.map(r=>r[1])
 return {polar:count(control),candidate:count(candidate),delta:interval(candidate,control),
   detected:candidate.filter(r=>r.kind).length,changed:candidate.filter(r=>r.changes).length}
}
export function report(enemy,batch){
 const data=id=>read('runs/s7/surge-'+id+'-'+enemy+'-'+batch+'.json')
 const search=enemy==='Gunner'&&batch===2?null:data('breach'),selection=data('select'),verify=data('verify')
 assert.equal(verify.summary.length,24)
 assert.equal(verify.records.length,48*verify.n)
 if(search)assert.equal(search.gens,search.history.length)
 assert.deepEqual(selection.challenger,verify.config[enemy])
 const rows=verify.records
 const native=rows.filter(([g])=>g.enemy===enemy)
 const variants=rows.filter(([g])=>g.enemy!==enemy)
 const novel=variants.filter(([g])=>['physics','uneven','open'].includes(g.mode))
 const compact=rows.map(([a,b])=>{
   assert.ok(!b.kind||b.kind===enemy)
   assert.deepEqual([a.seed,a.seat,a.enemy,a.mode],[b.seed,b.seat,b.enemy,b.mode])
   return [a.result,b.result,a.ticks,b.ticks,b.active,b.changes]
 })
 const training=total(search?.history.flat()??[]),screen=total(selection.rows),validation=total([verify.polar,verify.candidate])
 return {enemy,batch,training,screen,validation,total:total([training,screen,validation]),
   evolution:search?{gens:search.gens,size:search.size,n:search.n}:null,selection:selection.rows.map(({p,...r})=>r),
   selected:verify.selected,config:verify.config,all:aggregate(rows),native:aggregate(native),
   variants:aggregate(variants),novel:aggregate(novel),summary:verify.summary,
   starts:verify.n,seed:rows[0][0].seed,compact}
}
if(import.meta.main){
 const [enemy,b]=process.argv.slice(2)
 assert.ok(['Auto','Gunner'].includes(enemy)&&Number.isInteger(+b)&&+b>=0&&+b<40)
 const out=report(enemy,+b)
 save('runs/s7/surge-report-'+enemy+'-'+b+'.json',out)
 for(const key of ['total','all','native','variants','novel'])console.log(key,out[key])
}
