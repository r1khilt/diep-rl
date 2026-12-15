import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {Polar} from '../polar/recipe.js'
import {plan} from '../polar/bench.js'
import {digest} from '../matched.js'
const {roster}=read('season7/wild/first-wave.json')
export const Solstice={...Polar,glint:{mode:'learned',net:read('season7/glint/network.json'),steer:false}}
export const Facets={...Solstice,facets:{mode:'select'}}
export const Center={...Polar,glint:{mode:'coast',steer:false}}
const select=list=>Object.fromEntries(list.map(k=>[types[k].name.replace(/[^A-Za-z0-9]/g,''),roster[k]]))
const ids=Object.keys(roster).map(Number)
const players={Polar,Solstice}
export const away={seed:1340500000,n:24,limit:2250,players,
  bench:select([22,15,21,6,28,19,5,14,2,23,18,43])}
export const conditions=['center','open','physics','short','sampled','burst','uneven','half']
export const groups=[ [22,15,21,6,28,19], [5,14,2,23,18,43,39,40] ]
groups.push(ids.filter(k=>!groups.flat().includes(k)))
export const trials=groups.map((group,i)=>({
  seed:1340600000+i*50000,n:[32,24,8][i],limit:1500,conditions,
  players:i===2?{...players,Facets}:{...players,Center,Facets},bench:select(group)
}))
if(import.meta.main){
  console.log('Solstice',digest(Solstice))
  for(const [i,c] of trials.entries()){
    save('runs/s7/solstice-test-'+i+'-in.json',c)
    console.log(i,digest(c),plan(c).length*Object.keys(c.players).length)
  }
}
