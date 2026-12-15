import {Squall,compact} from './screen.js'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {rank} from '../jetty/search.js'
const trials={
  Gale:{
    Chase:{gap:65,orbit:.4,chase:1.4,aim:0,lead:.4},
    Lead:{lead:.42,extra:1,self:.55,aim:0,stack:.98},
    Guard:{aim:2,guard:215,orbit:.35,avoid:4,margin:16,turn:36},
    Dodge:{gap:105,aim:3,orbit:.65,avoid:7,forecast:.12,horizon:24,margin:18},
    Slide:{gap:180,turn:22,lead:.55,extra:0,drive:3,orbit:2.2,aim:0,self:.6},
    Rush:{gap:40,drive:4,orbit:.25,avoid:.45,chase:.45,lead:.65,extra:-1}
  },
  Snow:{
    Press:{delay:7,shift:1,commit:3,drive:.7,guard:330},
    Intercept:{delay:7.8,shift:.5,velocity:.9,margin:8,guard:530,stack:1,curve:.73},
    Slow:{delay:7,shift:1,velocity:.85,curve:.5,guard:590,drive:-.45},
    Direct:{delay:7,shift:0,guard:310,drive:.3,lead:.55,extra:0,margin:2,stack:1},
    Range:{delay:8,shift:0,guard:660,velocity:.9,curve:.7,stack:.96,margin:4},
    Cover:{delay:7,shift:0,wing:0,curve:.66,margin:8,guard:470,velocity:1}
  }
}
export function patch(actor,enemy,setting){
  const p=structuredClone(actor)
  Object.assign(enemy==='Gale'?p.guard.resync.long:p.lee.swarm.variable,setting)
  return p
}
export const roster={Gale:read('season7/wild/gale.json'),Snow:read('models/snow.json')}
if(import.meta.main)await pool(async(play,usage)=>{
  for(const [enemy,rival] of Object.entries(roster)){
    const test=(seed,n)=>Array.from({length:2*n},(_,j)=>({enemy,rival,seed:seed+(j>>1),seat:j%2,mode:enemy==='Gale'?'fixed':'combined',limit:1500,map:'danny'}))
    const actors=Object.fromEntries(Object.entries(trials[enemy]).map(([k,v])=>[k,patch(Squall,enemy,v)]))
    const seed=enemy==='Gale'?1902705000:1902706000
    const screen=await play({Squall,...actors},test(seed,12))
    const best=rank(screen).filter(r=>actors[r.name]).slice(0,2)
    console.log(enemy,usage);console.table(rank(screen))
    const check=await play({Squall,...Object.fromEntries(best.map(({name})=>[name,actors[name]]))},test(seed+100,40))
    console.table(rank(check))
    save('runs/s7/riptide-pressure-'+enemy+'.json',{trials:trials[enemy],screen:compact(screen),check:compact(check)})
  }
})
