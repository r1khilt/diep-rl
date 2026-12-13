import assert from 'node:assert/strict'
import {read,save} from './common.js'
import {duel} from './duel.js'
const tempo=read('models/tempo.json'),pivot=read('models/pivot.json'),trap=read('models/trap.json')
const {results:{Pivot,Trap}}=read('dashboard/s6-pairs.json')
const clips=[]
for(const sign of [1,-1]){
  const i=Pivot.findIndex((r,i)=>r.intervals.length&&sign*(r.result-Trap[i].result)>0)
  if(i===-1)continue
  for(const [player,p,sample] of [['Pivot',pivot,Pivot[i]],['Trap',trap,Trap[i]]]){
    const {trace,...g}=duel({...sample,policies:[p,tempo],stride:2})
    assert.deepEqual(g,sample)
    clips.push({...g,player,opponent:'Tempo',label:sign>0?'Pivot gains':'Pivot slips',trace})
  }
}
save('dashboard/s6-pivot-clips.json',clips)
