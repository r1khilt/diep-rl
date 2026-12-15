import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
const n=Number(process.argv[2]||2),seed=Number(process.argv[3]||1450100000)
assert.ok(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(seed)&&seed>=1450000000&&seed+12*n<=1460000000)
const local=name=>read('season7/'+name+'/local.json')
const Facets={...read('models/polar.json'),glint:{mode:'learned',net:read('season7/glint/network.json'),steer:false},facets:{mode:'select'}}
const players={PrismShift:local('prismshift'),Orbitals:local('orbitals'),Facets,Cascade:local('cascade')}
const rivals={Facets,Orbitals:players.Orbitals,Intercept:local('intercept')}
const records=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
let next=seed
const usage=await withPool(async play=>{
 for(let i=0;i<n;i++)for(const mode of ['standard','arena','open','physics'])for(const [enemy,b] of Object.entries(rivals)){
   const jobs=[0,1].flatMap(seat=>Object.values(players).map(a=>job(a,b,next,seat,mode,1500)))
   const games=await play(jobs)
   games.forEach((g,j)=>records[Object.keys(players)[j%4]].push({enemy,...g}))
   console.log(next++,games.map(g=>g.result).join(' '))
 }
},Number(process.env.S4_WORKERS||2))
const stats=Object.fromEntries(Object.entries(records).map(([k,gs])=>[k,{...summarize(gs),prismshiftMinus:interval(records.PrismShift,gs,4000,seed),
 byEnemy:Object.fromEntries(Object.keys(rivals).map(e=>[e,summarize(gs.filter(g=>g.enemy===e))]))}]))
console.log(usage,stats)
save('runs/s7/prismshift-'+seed+'.json',{records,usage,stats})
save('season7/prismshift/results.json',{seed,n,usage,stats})
