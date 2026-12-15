import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {file,Vortex,mutate,subset,targets,modes} from './game.js'

const make=(seed,n,bench,conditions)=>({seed,n,bench,conditions,limit:1500})
const other=['Rocketeer','Factory','GunnerTrapper','Overlord','Hunter','Sprayer','Gunner','Booster','Fighter','OctoTank','TripleTwin','Ranger']
export const panels={
 odd:make(2144100000,3,mutate(targets,2144110000,3),['lag1','lag3','lag5','thin']),
 unfamiliar:make(2144120000,3,mutate(targets,2144130000,2),['nearOdd','mid','displaced','lag9']),
 even:make(2144140000,2,mutate(targets,2144150000,2),['half','sampled','slowHalf','lag6','lag8']),
 burst:make(2144200000,4,mutate(targets,2144210000,3),['burst']),
 irregular:make(2144220000,2,mutate(targets,2144230000,2),['slowIn','fastIn','asym','sparseIn','dropGap','slower']),
 outside:make(2144240000,2,{...subset(other),Mirror:Vortex},['lag1','thin','lag5','sampled'])
}
export function study(k,rows){
 assert.ok(Object.hasOwn(panels,k))
 rows??=read(file(k+'-rows'))
 const panel=panels[k],players={Vortex}
 const model=read(file('model'))
 const strict=read('season7/kittiwake/strict.json')
 if(k!=='outside')players.Frozen={pilot:Vortex,model:strict}
 players.Petrel={pilot:Vortex,model}
 if(k==='burst')players.NoTree={pilot:Vortex,model:{...strict,drift:true}}
 const spec={...panel,players}
 const ids=Object.keys(players)
 const games=Object.fromEntries(ids.map(id=>[id,[]]))
 let j=0,seed=panel.seed
 for(const condition of panel.conditions){
  assert.ok(Object.hasOwn(modes,condition))
  for(const [enemy,w] of Object.entries(panel.bench))for(let i=0;i<panel.n;i++,seed++)for(const seat of [0,1]){
   const row=rows[j++]
   assert.deepEqual(Object.keys(row),ids)
   for(const id of ids){
    const g=row[id]
    assert.deepEqual([g.condition,g.enemy,g.seed,g.seat],[condition,enemy,seed,seat])
    assert.ok(g.hp.length===2&&g.hp.every(Number.isFinite))
    assert.equal(g.result,+(g.hp[0]>0)-+(g.hp[1]>0))
    assert.ok(Number.isSafeInteger(g.ticks)&&g.ticks>0&&g.ticks<=panel.limit)
    assert.equal(g.timeout,g.hp.every(h=>h>0))
    if(g.timeout)assert.equal(g.ticks,panel.limit)
    if(id!=='Vortex'){
     assert.ok(Number.isSafeInteger(g.changes)&&g.changes>=0&&g.changes<=g.ticks)
     if(!g.changes)assert.deepEqual([g.hp,g.ticks],[row.Vortex.hp,row.Vortex.ticks])
    }
    games[id].push({...g,tank:w.build.tank})
   }
  }
 }
 assert.equal(j,rows.length)
 return {spec,games}
}
