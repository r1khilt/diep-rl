import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {target,rivals} from '../weir/fit.js'
import {play,schedule} from './game.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
const file=k=>'season7/tidepool/'+k+'.json'
export function summary(rows){
 const out={}
 for(const name in rows[0]){
  const gs=rows.map(r=>r[name])
  const paired=key=>interval(gs,rows.map(r=>r[key]),4000,2059900000)
  out[name]={...summarize(gs),changed:gs.filter(g=>g.changes).length,
    commands:gs.reduce((s,g)=>s+g.changes,0),vsVariable:paired('Variable'),vsReef:paired('Reef')}
 }
 return out
}
export function run(label,seed,n,enemies,keys,arms){
 const data=[]
 for(const q of schedule(seed,n,enemies,keys)){
  const row={}
  for(const [k,p] of Object.entries(arms)){
   const g=play(q,enemies[q.enemy],p)
   if(row.Variable&&!g.changes)assert.deepEqual([g.hp,g.ticks],[row.Variable.hp,row.Variable.ticks])
   row[k]=g
  }
  data.push(row)
 }
 save(file(label+'-rows'),data)
 const out={all:summary(data)}
 const split=(k,fn)=>out[k]=summary(data.filter(r=>fn(r.Variable)))
 for(const k of keys)split(k,g=>g.condition===k)
 for(const seat of [0,1])split('seat'+seat,g=>g.seat===seat)
 if(enemies.GunnerTrapper)split('transfer',g=>g.enemy!=='GunnerTrapper')
 save(file(label),out)
 console.log(label,Object.entries(out.all).map(([k,v])=>[k,v.w,v.l,v.d,v.changed,v.vsVariable.mean]))
}
if(import.meta.main){
 const {models}=read(file('fit'))
 const arms={Variable:{},Reef:{force:true},Tidepool:{model:models.full},Gaps:{model:models.gaps},Actions:{model:models.actions}}
 for(const [i,k] of ['burst','reduced','heavy','fastIn','slowIn'].entries()){
  run('dev-'+k,2051000000+i*10000,6,{...target,...rivals(2051200000,3)},[k],arms)
 }
}
