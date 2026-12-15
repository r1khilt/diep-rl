import {read,save} from '../../season6/common.js'
import {detector} from './detect.js'
const path=k=>'season7/tack/'+k+'.json'
const yes=read(path('survey')).map(r=>r.rapid),no=read(path('negatives'))
export function first(cfg,g){
 const hit=detector(cfg)
 for(const [tick,...row] of g.frames)if(hit(tick,row))return tick
 return null
}
const candidates=[]
for(const count of [1,2,3,99])for(const span of [24,64,120])for(const pair of [true,false]){
 const cfg={count,span,pair}
 const neg=no.filter(g=>first(cfg,g)!==null)
 const hits=yes.filter(g=>first(cfg,g)!==null)
 const timely=hits.filter(g=>first(cfg,g)<=(g.first??72)).length
 const early=hits.filter(g=>first(cfg,g)<=72).length
 candidates.push({cfg,hits:hits.length,early,timely,misses:neg.map(g=>g.enemy)})
}
const safe=candidates.filter(g=>!g.misses.length&&g.cfg.count===99&&g.cfg.pair).sort((a,b)=>b.timely-a.timely||b.hits-a.hits)
if(!safe.length)throw Error('No safe trigger')
save(path('detector'),{selected:safe[0].cfg,candidates})
console.log(candidates)
