import assert from 'node:assert/strict'
import {read,save} from './common.js'
import {duel} from './duel.js'
const [vs,mirror,reference]=Object.values(read('dashboard/s6-trap.json').results)
const pair=mirror.rows.findIndex((g,i)=>g.result&&reference.rows[i].timeout)
const clips=[]
function record(player,opponent,sample,label){
  const policies=[player,opponent].map(name=>read('models/'+name.toLowerCase()+'.json'))
  const {trace,...game}=duel({...sample,policies,stride:2})
  assert.deepEqual(game,sample)
  clips.push({...game,player,opponent,label,trace})
}
record('Trap','Tempo',vs.rows.filter(g=>g.result>0).sort((a,b)=>a.ticks-b.ticks)[0],'Fastest Trap win')
record('Trap','Tempo',vs.rows.find(g=>g.result<0),'First Trap loss')
record('Trap','Trap',mirror.rows[pair],'Mirror knockout')
record('Tempo','Tempo',reference.rows[pair],'Matched timeout')
save('dashboard/s6-overtime-clips.json',clips)
