// Bounded follow-up. Advance the training archive, score every fixed board
// and write a new local result without changing the published leaderboards.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {file} from '../../season6/common.js'
const [number='2',rounds='8',amount='1']=process.argv.slice(2)
const first=Number(number),cycles=Number(amount)
assert.ok(Number.isInteger(first)&&first>=2&&Number.isInteger(cycles)&&cycles>=1&&first+cycles<=91)
assert.ok(Number.isInteger(Number(rounds))&&Number(rounds)>=2&&Number(rounds)<=50)
const run=(stage,...args)=>{
  const task=spawnSync(process.execPath,['season7/population/'+stage+'.js',...args],{cwd:file('./'),stdio:'inherit'})
  if(task.error)throw task.error
  if(task.status!==0)throw Error(stage+' stopped: '+(task.signal??task.status))
}
for(let epoch=first;epoch<first+cycles;epoch++){
  const tag='cycle'+epoch,path='runs/s7/pop-'+tag
  const prior=epoch===2?'season7/population/cycle1':'runs/s7/pop-cycle'+(epoch-1)
  assert.ok(!existsSync(file(path+'-lock.json')),'Cycle was already frozen')
  run('train',tag,String(epoch),rounds,prior+'.json',prior+'-lineup.json')
  run('freeze',tag)
  run('qualify',tag)
  run('confirm',tag,path+'-selection-report.json')
  run('boards',tag)
  run('blind',tag)
  run('report',tag,path+'-report.json')
}
