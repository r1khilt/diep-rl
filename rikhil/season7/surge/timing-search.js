// The prior pursuit experiment coupled movement and aim. This search
// keeps movement fixed while changing only release timing and lead.
import {count,save} from '../../season6/common.js'
import {match,plan} from './trials.js'
const p={rhythm:true,delay:0,stack:1,center:1.3,extra:0,lead:.7,drift:.9,sign:0}
export const arms=[null,p,{...p,sign:1},{...p,stack:.97,center:2,extra:-1,lead:.55,drift:.7},
 {...p,center:3,extra:1,lead:.9,drift:1.1},{...p,delay:6,center:1.5},{...p,sign:-1,delay:5.8},
 {...p,center:1,stack:1.03,lead:.8,drift:.5}]
export const jobs=['burst','uneven','half','sampled','short'].flatMap((mode,i)=>plan(1468005100+30*i,8,'Gunner',mode))
export function choose(results){
 const rows=arms.map((p,i)=>({p,...count(results[i])}))
 const points=r=>r.w+r.d/2
 const best=rows.slice(1).sort((a,b)=>points(b)-points(a))[0]
 return {enemy:'Gunner',batch:2,rows,chosen:points(best)>points(rows[0])?best.p:null,challenger:best.p}
}
if(import.meta.main){
 const results=arms.map(p=>jobs.map(q=>match(q,p?{Gunner:p}:null)))
 save('runs/s7/surge-select-Gunner-2.json',choose(results))
}
