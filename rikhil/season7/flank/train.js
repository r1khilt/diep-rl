import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {native} from './native.js'
import {Squall,player} from './arena.js'
import {defaults} from './index.js'

const bounds={
  lead:[-.1,1.45,.42],extra:[-5,7,2],own:[-1,2,.6],smooth:[.2,1,.24],
  sweep:[0,88,23],pulse:[1,18,5],drift:[-63,63,20],anticipate:[-1.8,1.8,.65],
  gap:[210,1070,190],orbit:[0,3.6,1],turn:[12,138,26],drive:[.2,4,1],chase:[-1,3,.8],
  avoid:[.2,15,3],margin:[1,51,12],horizon:[10,32,6],wall:[0,3,1],center:[-1,1,.6],
  vertical:[0,860,235],strafe:[0,3.3,1.1],offset:[-1,3,1]
}
function mutate(random,a,d){
  const b=structuredClone(a),p=b.flank
  for(const [key,[lo,hi,scale]] of Object.entries(bounds))if(random()<.27){
    const q=(p[key]??defaults[key]??0)+(random()+random()-1)*scale*d*2
    p[key]=+Math.min(hi,Math.max(lo,q)).toFixed(3)
  }
  if(random()<.25)b.build=player(43,Math.floor(random()*6),{},Math.floor(random()*6)).build
  return b
}
const initial=()=>Object.fromEntries(read('season7/flank/probe.json').results.filter(r=>r.player.build.tank===43).map(r=>[r.id,r.player]))
if(import.meta.main){
  const scale=process.argv[2]??'pilot'
  const [seed,rounds,width,n,cap]=({pilot:[1030100000,6,18,4,900],large:[1031100000,20,32,10,1200]})[scale]
  const random=rng(seed),history=[],parents=Object.values(initial())
  let elite=parents
  for(let i=0;i<rounds;i++){
    const roster={}
    for(let j=0;j<width;j++){
      const q=i===0&&j<parents.length?parents[j]:j<4?elite[j]:mutate(random,elite[Math.floor(random()*5)],1.4-.7*i/rounds)
      roster['p'+i+'-'+j]=q
    }
    const run=await native(roster,{Squall},seed+i*1000,n,cap)
    const results=run.results.map(({player,stats,id})=>({id,player,stats:stats.total}))
    results.sort((a,b)=>b.stats.points-a.stats.points||b.stats.w-a.stats.w||a.stats.ticks-b.stats.ticks)
    elite=results.map(r=>r.player)
    history.push({seed:run.seed,usage:run.usage,results})
    const q=results[0]
    console.error(i,q.stats.w,q.stats.l,q.stats.d,JSON.stringify(q.player))
    save('runs/s7/flank-'+scale+'.json',{seed,rounds,width,n,cap,history})
  }
}
