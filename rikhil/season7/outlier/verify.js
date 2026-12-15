import assert from 'node:assert/strict'
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {wild,train} from './screen.js'
import {original,playRound} from './train.js'
import {createHash} from 'node:crypto'

const local=id=>read('season7/'+id+'/local.json')
const players={Outlier:local('outlier'),Original:original}
const Facets={...read('models/polar.json'),glint:{mode:'learned',net:read('season7/glint/network.json'),steer:false},facets:{mode:'select'}}
const held={Facets,Intercept:local('intercept'),Cascade:local('cascade'),Venture:local('venture')}
const transfer={Overlord:wild[12],Factory:wild[52],Predator:wild[28],Penta:wild[14]}
const roster={...train,...held,...transfer}
const n=Number(process.argv[2]||16),seed=Number(process.argv[3]||1524000000)
assert.ok(Number.isSafeInteger(seed)&&seed>=1524000000)
const digest=createHash('sha256').update(JSON.stringify(players.Outlier)).digest('hex')
const stats={}
const usage=await withPool(async play=>{
 const records=await playRound(play,players,roster,seed,n)
 save('runs/s7/outlier-verify-'+seed+'.json',{records,players,roster})
 for(const [name,group] of Object.entries({train,held,transfer,...Object.fromEntries(Object.keys(roster).map(k=>[k,{[k]:true}]))})){
   const rows=Object.values(records).map(gs=>gs.filter(g=>Object.hasOwn(group,g.enemy)))
   const delta=interval(...rows,4000,seed)
   const [Outlier,Original]=rows.map(gs=>summarize(gs))
   stats[name]={Outlier,Original,delta}
   console.log(name,Outlier.points,Original.points,delta.lo,delta.hi)
 }
},Number(process.env.S4_WORKERS||2))
save('season7/outlier/verification.json',{seed,n,digest,usage,stats})
console.log(usage)
