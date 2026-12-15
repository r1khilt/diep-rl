import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {rank} from '../jetty/search.js'
const model=k=>read('models/'+k+'.json')
export const Squall=model('squall'),Jetty=model('jetty'),Beacon=model('beacon')
export const options={
  Scout:{},Guard:{defend:5,clear:.65,motion:0,hold:0},Cut:{motion:2,momentum:2,turn:.7,drift:.62,defend:1},
  Split:{motion:0,turn:.1,prefer:.13,drift:.87,hold:0,defend:1.7},
  Quick:{motion:.5,momentum:1.2,drift:.5,defend:.5,wide:.4,spread:4},
  Trap:{motion:0,momentum:0,drift:1,turn:2,wide:.04,hold:0,spread:4,defend:3}
}
export function jobs(seed,n,limit){
  return Object.entries({Jetty,Beacon}).flatMap(([enemy,rival],i)=>Array.from({length:2*n},(_,j)=>{
    const k=j>>1
    return {seed:seed+i*100+k,seat:j%2,enemy,rival,mode:'clean',map:['standard','open','arena','danny'][(i*2+k)%4],limit}
  }))
}
export const compact=table=>Object.fromEntries(Object.entries(table).map(([k,v])=>[k,v.map(r=>[r.result,r.ticks,...r.hp])]))
if(import.meta.main)await pool(async(play,usage)=>{
  const actors=Object.fromEntries(Object.entries(options).map(([k,aim])=>[k,{...Squall,riptide:{aim}}]))
  const screen=await play({Beacon,Jetty,...actors},jobs(1902701000,6,1050))
  const first=rank(screen)
  console.table(first)
  save('runs/s7/riptide-aim-screen.json',compact(screen))
  const best=first.filter(x=>actors[x.name]).slice(0,2)
  const check=await play({Beacon,...Object.fromEntries(best.map(x=>[x.name,actors[x.name]]))},jobs(1902702000,14,1500))
  console.table(rank(check))
  save('runs/s7/riptide-aim-check.json',compact(check))
  console.log(usage)
})
