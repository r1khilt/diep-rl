import {Squall,Beacon,Jetty,compact} from './screen.js'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {build} from '../builds.js'
import {tally} from '../gauntlet/report.js'
const trials={Stock:[3,2,0],Tank:[1,4,0],Body:[4,1,0],Regen:[3,1,1],Recover:[2,1,2],Stamina:[1,1,3],Survive:[2,2,1]}
const enemies={Jetty,Beacon,Veer:read('season7/gauntlet/counters/veer.json'),Gale:read('season7/wild/gale.json')}
const jobs=Object.entries(enemies).flatMap(([enemy,rival],i)=>Array.from({length:10},(_,j)=>({
  enemy,rival,seed:1902703000+i*100+(j>>1),seat:j%2,limit:1500,map:['standard','arena','open'][(i+(j>>1))%3],mode:i===3?'fixed':'clean'
})))
const players=Object.fromEntries(Object.entries(trials).map(([k,t])=>[k,
  {...Squall,build:build(42,[0,7,7,7,7,...t]),riptide:{mirror:true}}]))
await pool(async(play,usage)=>{
  const data=await play(players,jobs)
  console.table(Object.entries(data).map(([name,r])=>({name,...tally(r),...Object.fromEntries(Object.keys(enemies).map(k=>[k,tally(r.filter(g=>g.enemy===k)).score]))})))
  save('runs/s7/riptide-builds.json',{trials,records:compact(data)})
  console.log(usage)
})
