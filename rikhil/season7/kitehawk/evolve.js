import {run} from './run.js'
import {make,spread,wind} from './open.js'
import {players as probes} from './probe.js'
import {base as squad} from './squad.js'
import {base as escape} from './escape.js'
import {defaults as start} from '../pincer/index.js'
import {ordinary} from '../osprey/index.js'
import {wind as breeze} from '../osprey/wind.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'

const defaultParams={squad,escape,start:{...start,until:30,shove:5},quay:{...ordinary,lead:.87,precision:31,volley:8,follow:1,extra:0,pressure:1.4},wind:breeze}
const bounds={
 start:{until:[5,82],avoid:[.5,14],ahead:[9,42],shove:[0,13],range:[460,850],cross:[-5,4],sweep:[-2,5],wall:[0,6],ceiling:[0,6]},
 wind:{range:[450,1000],vertical:[470,840],orbit:[-4,6],margin:[0,24],screen:[-2,7],cross:[-5,4],turn:[9,85],avoid:[.5,22],drive:[0,10],stick:[-.8,2],stay:[-2,4]},
 escape:{risk:[1,27],margin:[1,22],spin:[-4,5],wall:[0,6],heavy:[.25,4],cover:[0,1],smooth:[-.5,2],retreat:[0,10],side:[0,10],pull:[0,9],zone:[460,840],range:[440,1050],lead:[1,34],commit:[6,17],along:[-3,6],bait:[-270,270],period:[24,100],blend:[-1,4],drift:[-2,4]},
 squad:{launchWidth:[-90,320],width:[-60,380],open:[10,110],deep:[0,460],charge:[0,460],split:[0,150],coast:[0,16],lead:[.43,1.3],extra:[-6,6],look:[0,25],mass:[1,30],dodge:[0,5],orbit:[0,300],pulse:[20,125],protect:[0,36],screen:[50,340]},
 quay:{depth:[0,445],flank:[30,330],split:[0,160],pulse:[0,320],brake:[1,15],pressure:[.25,4],lead:[.47,1.22],extra:[-6,6],avoid:[0,5],precision:[8,65],volley:[1,22],follow:[-1,3]}
}
const ints=new Set(['until','ahead','turn','commit','open','pulse','period','protect'])
const builds=['57777000','47777010','67776000','77775000','37777020','76776000']
const pick=(r,items)=>items[Math.floor(r()*items.length)]
export function vary(w,other,r,amp,locked){
 const p=structuredClone(w.kitehawk)
 const gene=other.kitehawk
 const chance=r()
 if(chance<.2)for(const k of ['quay','squad','startGroup','stopGroup'])p[k]=structuredClone(gene[k])
 else if(chance<.35)for(const k of ['wind','escape','engage','start'])p[k]=structuredClone(gene[k])
 if(r()<.10)p.squad=p.squad?undefined:{}
 if(r()<.15){
  if(p.escape){delete p.escape;p.wind=structuredClone(wind.wind)}
  else {delete p.wind;p.escape=structuredClone(pick(r,[{},probes.Shift.kitehawk.escape,probes.Drift.kitehawk.escape]))}
 }
 p.start??={};p.quay??={}
 for(const [name,data] of Object.entries(bounds)){
   if(!p[name])continue
   for(const [key,[lo,hi]] of Object.entries(data)){
    if(r()>.25)continue
    const std=Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
    const x=p[name][key]??defaultParams[name][key]
    if(!Number.isFinite(x))throw Error(name+'.'+key)
    p[name][key]=+Math.min(hi,Math.max(lo,x+amp*std*(hi-lo))).toFixed(ints.has(key)?0:3)
   }
 }
 if(r()<.24)p.engage=pick(r,[0,8,14,24,32,40,58,80])
 if(p.wind)p.wind.start=p.engage??p.start.until??32
 if(p.squad&&r()<.4){
   p.startGroup=pick(r,[0,6,12,24,42,60,80,100])
   p.stopGroup=r()<.25?p.startGroup+pick(r,[18,24,42,64,96]):undefined
 }
 const stats=locked?'57777000':r()<.18?pick(r,builds):w.build.stats.join('')
 return make({...p,volley:3},stats)
}
export function rank(data,players){
 const rankings=[]
 const m=2*data.n*data.enemies.length
 for(const [id,rows] of Object.entries(data.rows)){
   const hp=138+players[id].build.stats[6]*20
   const points=rows.reduce((v,q)=>v+(1+q[0])/2,0)/rows.length
   const damage=rows.reduce((v,q)=>v+q[2]/hp-q[3]/178,0)/rows.length
   const per=data.conditions.map((c,i)=>rows.slice(i*m,(i+1)*m).reduce((v,q)=>v+(1+q[0])/2,0)/m)
   const fitness=.92*points+.08*Math.min(...per)+.145*damage
   rankings.push({id,points,damage,fitness,per})
 }
 return rankings.sort((a,b)=>b.fitness-a.fitness)
}
export async function evolve({name='evolve',seed=1670200000,gens=20,size=22,n=2,locked=false}={}){
 const r=rng(seed),rounds=[]
 let elites=[make({...wind,volley:3}),...['Screen','Drift','Keep','Hatch','Disc','Shift','Sidestep','Shield','Team','Flick'].map(k=>make({...probes[k].kitehawk,volley:3}))]
 if(!locked)elites.push(...builds.slice(1).map(b=>make({...wind,volley:3},b)))
 for(let g=0;g<gens;g++){
   const players={}
   for(let i=0;i<size;i++){
    players['K'+i]=elites[i]??vary(pick(r,elites),pick(r,elites),r,g%4===0?.225:.11,locked)
   }
   const modes=['standard','arena','open','lag','physics']
   modes.splice(g%5,1)
   const data=await run(name+'-'+g,players,seed+g*1000,n,950,spread,modes,true)
   const ranking=rank(data,players)
   console.log(g,data.usage,ranking[0].points,ranking[0].id,players[ranking[0].id].build.stats.join(''))
   const selected=ranking.slice(0,5)
   const control=ranking.find(q=>players[q.id].build.stats[0]===5)
   if(control&&!selected.includes(control))selected.push(control)
   elites=selected.map(q=>players[q.id])
   rounds.push({players,data,ranking})
   save('runs/s7/kitehawk-'+name+'.json',{seed,size,n,locked,rounds})
 }
}
if(import.meta.main)await evolve()
