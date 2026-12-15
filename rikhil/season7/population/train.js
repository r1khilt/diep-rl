import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {file,save,read} from '../../season6/common.js'
import {admit} from './confirm.js'
import {initial,history,generation,hash} from './population.js'
const [tag='cycle1',index='1',count='4',previous,selection]=process.argv.slice(2)
const epoch=Number(index),rounds=Number(count)
assert.ok(/^[a-z0-9-]+$/i.test(tag)&&Number.isInteger(epoch)&&epoch>=1&&epoch<=90)
assert.ok(Number.isInteger(rounds)&&rounds>=2&&rounds<=50)
const path='runs/s7/pop-'+tag
assert.ok(!existsSync(file(path+'.json'))&&!existsSync(file(path+'-g1.json')),'Use a fresh output name')
const seed=1800000000+(epoch-1)*1000000
if(previous)assert.match(previous,/^(runs\/s7\/pop-|season7\/population\/)[a-z0-9-]+\.json$/i)
let state=previous?read(previous):{roster:initial(seed),leader:history.Tidal,archive:[history.Tidal],
  threats:[history.Tidal,history.Kestrel,history.Orbit,history.Pioneer]}
assert.equal(state.epoch??0,epoch-1)
if(previous){
  const {freeze,...body}=state
  assert.equal(hash(body),freeze,'Changed parent checkpoint')
  assert.equal(body.log.length,body.rounds)
  if(selection){
    assert.match(selection,/^(runs\/s7\/pop-|season7\/population\/)[a-z0-9-]+-lineup\.json$/i)
    const confirmation=selection==='season7/population/cycle1-lineup.json'
      ?'dashboard/population-selection.json':selection.replace(/-lineup\.json$/,'-selection-report.json')
    state.threats=Object.values(admit(state,read(selection),read(confirmation)))
  }
}
const origin=state.roster,log=[]
await withPool(async(play,usage)=>{
  for(let i=0;i<rounds;i++){
    if(existsSync('runs/s7/STOP'))throw Error('Stopped')
    state=await generation(play,state,i,seed+10000*i,640)
    log.push(state.round)
    const snapshot={epoch,seed,rounds,limit:640,usage,origin,log,...state}
    save(path+'-g'+(i+1)+'.json',snapshot)
    console.log(i+1,usage.jobs,usage.ticks,state.round.logs.filter(r=>r.accepted).length,state.round.challenger,state.round.before,state.round.after)
    if(i+1===rounds)save(path+'.json',{...snapshot,freeze:hash(snapshot)})
  }
},Number(process.env.S4_MAX_WORKERS||5))
