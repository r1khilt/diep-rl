// Use new starts to test the simpler forecast on the same 15 modified
// opponents as transfer.js. The camera variants share positions.
import {read,save} from '../../season6/common.js'
import {run,analyze} from '../polar/away.js'
import {fresh} from './transfer.js'
const {players,bench}=fresh
export const replica={players,bench,seed:1342600000,n:40,limit:2250}
export const evaluate=q=>analyze(q,replica)
if(import.meta.main){
  const tag='solstice-replica'
  const q=process.argv[2]==='run'?await run(replica,tag):read('runs/s7/'+tag+'.json')
  const out=evaluate(q)
  save('season7/solstice/replica.json',q)
  for(const mode of ['native','settled']){
    console.log(mode,out[mode].classes)
    for(const [id,t] of Object.entries(out[mode].byEnemy))console.log(id,t.delta.mean)
  }
}
