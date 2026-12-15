import {read} from '../../season6/common.js'
import {playable} from './playable.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {check} from '../polar/bench.js'
import {fresh} from './confirm.js'
import {primary,Lumen} from './setup.js'
import {panels as wide} from './scale.js'

export const Bearing=playable('Bearing',read),Learned=playable('TernionLearned',read)
const symmetric=['short','jitter','loss','uneven','burst']
const solo=['arenaLoss','soloJitter','soloLoss','soloBurst','soloDrop']
const tri=(seed,n,bench,conditions)=>({seed,n,bench,conditions,players:{Lumen,Bearing,Learned},limit:1500})
export const panels={
  room:tri(1797981000,3,fresh,['arenaLoss','soloBurst']),
  compare:tri(1797981500,10,{...primary,...fresh},symmetric),
  solo:tri(1797982600,10,{...primary,...fresh},solo),
  different:tri(1797983800,12,wide.changed.bench,symmetric),
  varied:tri(1797985000,12,wide.changed.bench,solo),
  trained:tri(1797986500,8,wide.peers.bench,[...symmetric,...solo])
}
if(import.meta.main){
  const [op,...names]=process.argv.slice(2)
  if(op==='report')for(const k of names){
    const c=panels[k],g=check(c,read('season7/ternion/'+k+'.json'))
    for(const [name,rows] of Object.entries(g)){
      const {after:a,delta:d}=table(rows,g.Lumen,c.seed,false)
      console.log(k,name,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(100*v).toFixed(2)))
    }
  }else await experiment('ternion',panels)
}
