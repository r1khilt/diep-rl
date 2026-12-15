import {read,save} from '../../season6/common.js'
import {Rapid5} from '../sundial/speed.js'
import {play,schedule,reference} from './game.js'
import {target,rivals} from '../weir/fit.js'
import {entireField} from '../sextant/panel.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'
const file=k=>'season7/tidepool/'+k+'.json'
const model={early:true,releases:3,margin:.04}
save(file('early'),model)
function run(name,seed,n,enemies,modes,pilot){
 const base=pilot===Rapid5?'Rapid5':'Variable'
 const arms={[base]:{},Reef:{force:true},Tidepool:{model}}
 const rows=[]
 for(const q of schedule(seed,n,enemies,modes)){
   const row={}
   for(const [k,p] of Object.entries(arms)){
    const g=play(q,enemies[q.enemy],p,1500,pilot)
    if(row[base]&&!g.changes)assert.deepEqual([g.ticks,g.hp],[row[base].ticks,row[base].hp])
    row[k]=g
   }
   rows.push(row)
 }
 save(file(name+'-rows'),rows)
 function summary(mask){
  const matches=rows.filter(r=>mask(r[base]))
  const out={}
  for(const k in arms){
    const gs=matches.map(r=>r[k])
    const delta=key=>interval(gs,matches.map(r=>r[key]),4000,2059900000)
    out[k]={...summarize(gs),changed:gs.filter(g=>g.changes).length,
      commands:gs.reduce((s,g)=>s+g.changes,0),vsBase:delta(base),vsReef:delta('Reef')}
  }
  return out
 }
 const stats={all:summary(()=>true)}
 for(const mode of modes)stats[mode]=summary(g=>g.condition===mode)
 if(enemies.GunnerTrapper)stats.transfer=summary(g=>g.enemy!=='GunnerTrapper')
 for(const seat of [0,1])stats['seat'+seat]=summary(g=>g.seat===seat)
 save(file(name),stats)
 console.log(name,Object.values(stats.all).map(v=>[v.w,v.l,v.d,v.changed,v.vsBase.mean]))
}
const shift=['heavy','reduced','slowIn','hard','split','fastIn','uneven','jitter']
const off=Object.fromEntries(['Gunner','AutoGunner','AutoTrapper','Battleship','Factory','Trapper'].map(k=>[k,entireField[k]]))
for(const [i,pilot] of [reference,Rapid5].entries()){
 const start=2058000000+i*50000
 const id=i?'rapid':'variable'
 run(id+'-burst',start,24,{...target,...rivals(start+10000,7)},['burst'],pilot)
 run(id+'-shift',start+20000,6,rivals(start+30000,4),shift,pilot)
 run(id+'-off',start+40000,2,off,['burst'],pilot)
}
