// Matched examples only. Neither replay selection nor telemetry is a training input.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {duel} from '../../season6/duel.js'
import {types} from '../builds.js'
import {plan} from '../polar/bench.js'
import {actions} from './options.js'
import {panels} from './panel.js'

export const layout=[['counter',0],['fresh',131]]
export function sample(fit,packets){
  const trials=panels(fit),clips=[]
  for(const [panel,i] of layout){
    const spec=trials[panel],task=plan(spec)[i]
    const {seed,seat,condition,enemy}=task
    assert.equal(condition,'center')
    const rival=spec.bench[enemy]
    for(const id of ['Sextant','Recurrent','Equinox']){
      const player=spec.players[id]
      const game=duel({policies:[player,rival],seed,seat,condition:'standard',limit:spec.limit,stride:3})
      const {result,ticks,trace}=game
      const truth=packets[panel].records[id][i]
      assert.deepEqual([result,ticks,+game.timeout],truth.slice(0,3))
      const [a,b]=[id==='Recurrent'?'Sextant GRU':id,types[rival.build.tank].name]
      const hp=trace[0].slice(1,3).map(q=>q[2])
      const choice=game.sample?.choice
      const at=choice===undefined?null:game.sample.t
      clips.push({a,b,condition:'standard',classes:[types[player.build.tank].name,b],enemy,id,panel,
        seed,seat,ticks,side:3000,trace,hp,result,option:actions[choice??0],at})
    }
  }
  return clips
}
if(import.meta.main){
  const packets=Object.fromEntries(layout.map(([key])=>[key,read('runs/s7/sextant-check-'+key+'.json')]))
  const clips=sample(read('season7/sextant/pilot.json'),packets)
  save('dashboard/s7-sextant-clips.json',clips)
  for(const g of clips)console.log(g.a,g.enemy,g.result,g.ticks,g.at,g.option)
}
