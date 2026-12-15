// Follow-up controls, keeping the same opponent rotation as Tidal's.
// The primary archive and its digest remain unchanged.
import {save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {hash} from '../population/population.js'
import {locked,schedule} from './field.js'
import {compact} from './run.js'

const bank=locked(),jobs=schedule(bank,true)
await pool(async(play,usage)=>{
  const outcomes={}
  for(const player of ['Squall','Pulse']){
    const {duels}=await play({duels:bank.players[player]},jobs)
    outcomes[player]=compact(jobs,duels)
    console.log(player,usage)
  }
  const body={lock:bank.manifest.lock,outcomes}
  save('runs/s7/gauntlet-controls.json',{...body,digest:hash(body)})
})
