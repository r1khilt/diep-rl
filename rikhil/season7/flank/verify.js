import {Squall} from './arena.js'
import {native} from './native.js'
import {Flank,Swift,Wild} from './lock.js'
import {interval} from '../stats.js'
const seed=1030300000,n=96
const result=await native({Flank,Swift,Wild},{Squall},seed,n,1500)
const [a,b,c]=result.results
const rows=r=>r.outcomes.map((result,i)=>({seed:seed+(i>>1),seat:i%2,enemy:'Squall',condition:'native',result}))
result.delta={Swift:interval(rows(a),rows(b)),Wild:interval(rows(a),rows(c))}
for(const r of result.results)console.error(r.id,r.stats.total)
console.log(JSON.stringify(result))
