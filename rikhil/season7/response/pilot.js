import {read,save} from '../../season6/common.js'
import {fit} from './fit.js'
import {packet,evaluate} from './evaluate.js'
const c=read('runs/s7/contact-pilot-in.json')
const training=fit(c,[read('runs/s7/contact-pilot.json')])
const {model,...report}=training
const spec=packet(c,training,1248000000,1,960)
save('season7/response/local.json',model)
const {records,stats,usage,seed,n,limit}=await evaluate(spec)
const returns=Object.fromEntries(Object.entries(records).map(([id,rows])=>[id,rows.map(g=>g.result)]))
const choices=Object.fromEntries(Object.entries(records).filter(([id])=>id!=='Intercept')
  .map(([id,rows])=>[id,rows.map(g=>g.sample.code)]))
const {ridge,...summary}=report
save('season7/response/pilot.json',{training:summary,confirmation:{seed,n,limit,stats,usage,returns,choices}})
for(const [id,q] of Object.entries(stats))console.log(id,q.w,q.l,q.d,q.delta)
