import {Squall,Beacon,Jetty,options,compact,jobs} from './screen.js'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {build} from '../builds.js'
import {tally} from '../gauntlet/report.js'

export const cut={distance:325,danger:115,slide:.35,match:.35,margin:34,avoid:18,drive:2.5,tail:.15,floor:.2,matchTurn:1.3,flee:85}
export const survive=build(42,[0,7,7,7,7,2,2,1])
const guard={...Squall,riptide:{aim:options.Guard}}
const both={...Squall,riptide:{aim:options.Guard,move:cut}}
const players={Guard:guard,GuardRegen:{...guard,build:survive},Both:both,BothRegen:{...both,build:survive},Jetty,Beacon}
const enemies={Veer:read('season7/gauntlet/counters/veer.json'),Gale:read('season7/wild/gale.json'),Snow:read('models/snow.json')}
const pressure=Object.entries(enemies).flatMap(([enemy,rival],k)=>Array.from({length:16},(_,j)=>({
  enemy,rival,seed:1902704300+k*100+(j>>1),seat:j%2,limit:1500,map:k===0?'open':'danny',mode:['clean','fixed','combined'][k]
})))
if(import.meta.main)await pool(async(play,usage)=>{
  for(const [name,actors,board] of [['mirror',players,jobs(1902704000,14,1500)],['pressure',{Guard:guard,GuardRegen:players.GuardRegen},pressure]]){
    const data=await play(actors,board)
    console.table(Object.entries(data).map(([name,r])=>({name,...tally(r),...Object.fromEntries([...new Set(board.map(j=>j.enemy))].map(k=>[k,tally(r.filter(g=>g.enemy===k)).score]))})))
    save('runs/s7/riptide-combine-'+name+'.json',compact(data))
    console.log(usage)
  }
})
