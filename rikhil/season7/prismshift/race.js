import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'

const local=name=>read('season7/'+name+'/local.json')
const Facets={...read('models/polar.json'),glint:{mode:'learned',net:read('season7/glint/network.json'),steer:false},facets:{mode:'select'}}
const frozen=local('orbitals')
const rivals={Facets,Orbitals:frozen,Intercept:local('intercept'),Cascade:local('cascade')}
const modes=['standard','arena','open','physics']
// Arms control engagement distance, bullet avoidance and the duration of each turn.
// Target the outcome of the entire duel. Timeouts and double KOs count half.
export const arms={
 Keep:{},
 Close:{gap:255,drive:3.5,slide:.6,danger:12},
 Kite:{gap:530,drive:3.5,slide:.4,danger:15},
 Dodge:{danger:35,hold:.25,slide:.45},
 Wall:{gap:450,danger:60,hold:.15,slide:.25,drive:1.4},
 Pulse:{turn:23,slide:1.7,danger:20},
 Spiral:{turn:250,slide:1.8,danger:14,hold:.2},
 Track:{turn:180,slide:.15,danger:18,attack:2,drive:1.35},
 Brake:{drive:.75,danger:14,slide:.1,hold:.1,attack:.1},
 Rush:{gap:205,attack:3,drive:2,danger:24,hold:.15},
 Flit:{gap:320,drive:1.7,turn:12,danger:14,slide:2.5},
 Evade:{gap:400,drive:1.3,attack:0,slide:.7,turn:77,danger:120}
}
export const policy=p=>({...frozen,breakwater:{...frozen.breakwater,...p}})
export function schedule(seed,n){
 assert.ok(Number.isSafeInteger(seed)&&seed>=1450000000&&seed+n<=1460000000&&Number.isInteger(n)&&n>0&&n%16===0)
 return Array.from({length:n},(_,i)=>({seed:seed+i,enemy:Object.keys(rivals)[i%4],condition:modes[(i>>2)%4]}))
}
async function round(play,names,seed,n){
 const rows=Object.fromEntries(names.map(k=>[k,[]]))
 const starts=schedule(seed,n)
 for(let i=0;i<starts.length;i+=4){
  const games=await play(starts.slice(i,i+4).flatMap(s=>[0,1].flatMap(seat=>names.map(k=>
    job(policy(arms[k]),rivals[s.enemy],s.seed,seat,s.condition,1500)))))
  games.forEach((g,j)=>rows[names[j%names.length]].push({...g,enemy:starts[i+Math.floor(j/(2*names.length))].enemy}))
  if((i+4)%32===0)console.log(seed,i+4)
 }
 const scores=Object.fromEntries(names.map(k=>[k,{...summarize(rows[k]),minusKeep:interval(rows[k],rows.Keep,4000,seed),
 byEnemy:Object.fromEntries(Object.keys(rivals).map(e=>[e,summarize(rows[k].filter(g=>g.enemy===e))]))}]))
 save('runs/s7/prismshift-race-'+seed+'.json',{rows,scores})
 console.log(seed,Object.fromEntries(names.map(k=>[k,scores[k].points])))
 return {seed,n,scores}
}
if(import.meta.main){
 const scale=Number(process.argv[2]||1)
 assert.ok(Number.isInteger(scale)&&scale>=1&&scale<=64)
 const stages=[]
 const usage=await withPool(async (play,u)=>{
   let active=Object.keys(arms)
   for(const [stage,n,keep] of [[0,32,5],[1,80,2],[2,160,1],[3,512,1]]){
     const r=await round(play,active,1451000000+stage*1000000,n*scale)
     stages.push(r)
     const score=k=>stages.reduce((s,x)=>s+x.scores[k].points*x.n,0)
     active=['Keep',...active.slice(1).sort((a,b)=>score(b)-score(a)).slice(0,keep)]
     if(stage===2)save('season7/prismshift/tactical.json',policy(arms[active[1]]))
     save('season7/prismshift/race.json',{scale,active,stages,usage:u})
   }
 },Number(process.env.S4_WORKERS||2))
 console.log(usage)
}
