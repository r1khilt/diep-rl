import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {locked,schedule} from './field.js'
import {hash} from '../population/population.js'

const bank=locked()
export function compact(jobs,rows){
  assert.equal(rows.length,jobs.length)
  return jobs.map(({seed,seat,enemy,map,mode},i)=>{
    const r=rows[i]
    assert.deepEqual([r.seed,r.seat,r.enemy,r.map,r.mode],[seed,seat,enemy,map,mode])
    return [r.result,r.ticks]
  })
}
if(import.meta.main)await pool(async(play,usage)=>{
  const outcomes={},all=schedule(bank),base=schedule(bank,true)
  for(const player of ['Original',...Object.keys(bank.players)]){
    const control=player==='Original'
    const jobs=control?base:all
    const {duels}=await play({duels:bank.players[control?'Tidal':player]},jobs)
    outcomes[player]=compact(jobs,duels)
    console.log(player,usage)
    const body={lock:bank.manifest.lock,outcomes}
    save('runs/s7/gauntlet-duels.json',{...body,digest:hash(body)})
  }
})
