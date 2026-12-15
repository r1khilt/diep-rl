import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {comparison} from './challenge.js'
import {schedule} from './evaluate.js'
import {interval} from '../stats.js'

const c=read('runs/s7/intercept-pilot-in.json'),pilot=read('runs/s7/intercept-fit.json')
const robust=read('runs/s7/intercept-robust.json')
const prior=read('season7/intercept/pilot.json')
const linear=read('runs/s7/intercept-linear.json')
const {seed,n,scores}=prior.confirmation
assert.equal(seed,linear.seed)
const spec=comparison(c,pilot,robust,seed,n)
const rows=returns=>schedule(spec).flatMap((s,i)=>[0,1].map(seat=>({...s,seat,result:returns[2*i+seat]})))
assert.deepEqual(linear.scores.Coast.returns,scores.Coast.returns)
for(const [k,g] of Object.entries(linear.scores)){
  assert.equal(g.returns.length,scores.Intercept.returns.length)
  assert.deepEqual(g.versus,interval(rows(scores.Intercept.returns),rows(g.returns),4000,seed))
  console.log(k,g.w,g.l,g.d,g.points,g.versus)
}
const {model,...diagnostic}=robust
save('season7/intercept/additional.json',{linear,diagnostic})
