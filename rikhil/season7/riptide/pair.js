import {Squall,options,compact,jobs} from './screen.js'
import {cut} from './combine.js'
import {save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {rank} from '../jetty/search.js'
import {tally} from '../gauntlet/report.js'

export const curl={distance:355,danger:65,slide:.05,match:.1,margin:26,avoid:24,drive:2.4,tail:.1,floor:.3,
  matchTurn:.55,flee:140,filter:.45,delay:1,queue:1,soft:1.3}
export const haze={distance:315,danger:100,slide:.15,match:.1,margin:30,avoid:16,drive:3,tail:.15,floor:.12,
  matchTurn:-1.9,flee:120}
const aim=options.Guard
export const choices={Curl:{aim,move:curl},Cut:{aim,move:cut},Haze:{aim,move:haze},Guard:{aim}}
if(import.meta.main)await pool(async(play,usage)=>{
  const actors=Object.fromEntries(Object.entries(choices).map(([name,riptide])=>[name,{...Squall,riptide}]))
  const rows=await play(actors,jobs(1902707000,20,1500))
  const table=rank(rows)
  console.table(table.map(r=>({...r,...Object.fromEntries(['Jetty','Beacon'].map(k=>[k,tally(rows[r.name].filter(g=>g.enemy===k)).score]))})))
  save('runs/s7/riptide-pair.json',compact(rows))
  console.log(usage)
})
