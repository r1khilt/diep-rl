import {play,schedule,subset,file} from './game.js'
import {save,read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {createKittiwake} from './index.js'
export const tree=read(file('tree'))
export const targets=['Triplet','Twin','MachineGun','PentaShot','Streamliner','GunnerTrapper']
export const options={}
for(const spin of [0,8])for(const lead of [.4,.85,1.2]){
 const stay=spin===0?.13:0
 options['P'+Object.keys(options).length]={spin,lead,stay,noise:1.4,min:.12,center:1.7}
}
export function run(label,arms,seed,n,enemies,keys){
 const records=[],stats={}
 for(const q of schedule(seed,n,enemies,keys)){
  const row={}
  for(const [id,p] of Object.entries(arms)){
   row[id]=play(q,enemies[q.enemy],p?(side,base)=>createKittiwake(p,side,base):null)
  }
  records.push(row)
 }
 for(const key of keys){
  stats[key]={}
  for(const k in arms){
   const gs=records.filter(r=>r[k].condition===key).map(r=>r[k])
   const s=stats[key][k]={...summarize(gs),changed:gs.filter(g=>g.changes).length}
   console.log(label,key,k,s.w,s.l,s.d,s.changed)
  }
 }
 save(file(label+'-rows'),records)
 save(file(label),stats)
 return stats
}
if(import.meta.main){
 const arms={Rapid5:null,...Object.fromEntries(Object.entries(options).map(([k,rule])=>[k,{tree,rule}]))}
 for(const key of ['burst','sampled'])run('screen-'+key,arms,key==='burst'?2142040000:2142050000,3,subset(targets),[key])
}
