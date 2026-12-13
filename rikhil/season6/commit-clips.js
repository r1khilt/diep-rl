import assert from 'node:assert/strict'
import {read,save} from './common.js'
import {duel} from './duel.js'
const tempo=read('models/tempo.json')
const clips=[]
for(const player of ['Hunt','Commit']){
  const name=player.toLowerCase(),p=read('models/'+name+'.json')
  const {results}=read('dashboard/s6-'+name+'.json')
  const active=results[player].filter(g=>g.intervals.length)
  const chosen=[active.find(g=>g.result>0),active.find(g=>g.result<0)]
  if(!chosen.some(Boolean))chosen.push(active[0]||results[player][0])
  for(const sample of chosen.filter(Boolean)){
    const {trace,...game}=duel({...sample,policies:[p,tempo],stride:2})
    assert.deepEqual(game,sample)
    const label=game.result>0?'Win':game.result<0?'Loss':'Draw'
    clips.push({player,opponent:'Tempo',...game,label,trace})
  }
}
save('dashboard/s6-commit-clips.json',clips)
