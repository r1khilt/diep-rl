import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {once,register} from './freeze.js'
import {hash} from './population.js'
import {lineup} from './lineup.js'
import {measure} from './qualify.js'

export function confirm(s,selection,result){
  const {training,chosen,confirmation}=selection
  const {Tempo,Pulse,Tidal}=register(s).players
  const refs={Tempo,Pulse,Tidal}
  const opponents=lineup(s,selection)
  assert.equal(result.lock,hash(selection))
  assert.equal(result.cells.length,chosen.length)
  for(const [i,row] of result.cells.entries()){
    const pick=chosen[i]
    assert.equal(row.id,pick.id)
    assert.equal(row.index,pick.index)
    assert.equal(row.tank,pick.tank)
    if(!row.index)assert.deepEqual(row.before,row.after)
    assert.equal(hash(opponents[row.id]),pick.hashes[pick.index])
  }
  assert.deepEqual(measure(result.cells,refs,confirmation),result.score)
  const jobs=chosen.reduce((n,x)=>n+x.scores.flat().length,0)+
    (chosen.length+chosen.filter(x=>x.index).length)*confirmation.modes.length*confirmation.n*6
  assert.equal(result.usage.jobs,jobs)
  return {training,lock:result.lock,usage:result.usage,confirmation,score:result.score,
    candidates:chosen.reduce((n,c)=>n+c.hashes.length,0),cells:result.cells}
}
// Keep the existing field when an initial screening win fails to transfer.
export function admit(s,selection,report){
  const check=confirm(s,selection,report)
  return check.score.delta.lo>0?lineup(s,selection):register(s).current
}
if(import.meta.main){
  const [tag='cycle1',target='runs/s7/pop-confirm.json']=process.argv.slice(2)
  assert.match(tag,/^[a-z0-9-]+$/i)
  const get=suffix=>read('runs/s7/pop-'+tag+suffix+'.json')
  const selection=get('-lineup')
  const out=confirm(get(''),selection,get('-quality'))
  save(target,out)
  if(process.argv.includes('--archive'))once('season7/population/'+tag+'-lineup.json',selection)
  console.log(out.score)
}
