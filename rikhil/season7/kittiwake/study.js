import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {Rapid5} from '../sundial/speed.js'
import {file,mutate,subset,schedule} from './game.js'

const focus=['Triplet','Twin','PentaShot','MachineGun','Streamliner']
const other=['AutoGunner','Overseer','Ranger','Factory','Skimmer','Hunter','Sprayer','GunnerTrapper',
  'Overlord','TripleTwin','Booster','Fighter','AutoTrapper','Rocketeer','Tank','Hybrid']
const standard=['burst','sampled']
const design=(seed,n,bench,conditions)=>({seed,n,bench,conditions,limit:1500})
const panels={
  main:design(2142300000,5,mutate(focus,2142310000,4),standard),
  shift:design(2142320000,2,mutate(focus,2142330000,2),['faster','slower','sparse','jitter','half']),
  off:design(2142340000,2,subset(other),standard)
}
export function study(k,rows=read(file('strict-'+k+'-rows'))){
  assert.ok(Object.hasOwn(panels,k))
  const panel=panels[k],players={Rapid5,Kittiwake:{pilot:Rapid5,model:read(file('strict'))}}
  const spec={...panel,players}
  const jobs=Array.from(schedule(spec.seed,spec.n,spec.bench,spec.conditions))
  assert.equal(rows.length,jobs.length)
  const games={Rapid5:[],Kittiwake:[]}
  for(const [i,q] of jobs.entries()){
    assert.deepEqual(Object.keys(rows[i]),Object.keys(players))
    for(const id of Object.keys(players)){
      const g=rows[i][id]
      for(const key of Object.keys(q))assert.equal(g[key],q[key])
      assert.ok(g.hp.length===2&&g.hp.every(Number.isFinite))
      assert.equal(g.result,+(g.hp[0]>0)-+(g.hp[1]>0))
      assert.ok(Number.isSafeInteger(g.ticks)&&g.ticks>0&&g.ticks<=spec.limit)
      assert.equal(g.timeout,g.hp.every(h=>h>0))
      if(g.timeout)assert.equal(g.ticks,spec.limit)
      if(id==='Kittiwake'){
        assert.ok(Number.isSafeInteger(g.changes)&&g.changes>=0&&g.changes<=g.ticks)
        if(!g.changes){
          assert.deepEqual(g.hp,rows[i].Rapid5.hp)
          assert.equal(g.ticks,rows[i].Rapid5.ticks)
        }
      }
      games[id].push({...g,tank:spec.bench[g.enemy].build.tank})
    }
  }
  return {spec,games}
}
