// Generate input for the shared cross-match evaluator. Optionally provide
// a Series 7 roster with additional challengers, then a training output.
import {read,save} from '../../season6/common.js'
import {striker,base} from './index.js'
const [source='-',checkpoint='-',name='striker-check']=process.argv.slice(2)
const input=source==='-'?{}:read(source)
const challengers={...input.bench,...input.players}
const heavy={gap:530,orbit:.9,margin:40,avoid:10,lead:.7,extra:-1,center:-.3,horizon:24}
const fan={gap:435,orbit:1.4,margin:27,avoid:5,lead:.6,extra:-1,center:-.3,heavy,turn:23,stack:.84}
const stats=[0,7,7,7,7,2,3,0]
const players={
  sieve:striker(stats,{...fan,swarm:base}),
  lake:striker([2,7,7,7,6,0,4,0],{...fan,swarm:{gap:340,orbit:.62,margin:16,center:.41,avoid:3,lead:.87,extra:1.3,stack:1}}),
  seal:striker(stats,{...fan,swarm:{...base,gap:330,retreat:1.9}})
}
if(checkpoint!=='-')players.trained=read(checkpoint).best
const bench={}
for(const key of ['talonG','Wcurl19','Pcurl19o'])if(challengers[key])bench[key]=challengers[key]
if(!Object.keys(bench).length)bench.Pioneer=read('models/pioneer.json')
for(const key of ['Prism','Orbit'])bench[key]=challengers[key]??read('models/'+key.toLowerCase()+'.json')
bench.Tempo='Tempo'
save('runs/s7/'+name+'.json',{players,bench,modes:['standard','lag','physics','arena','open'],detail:true})
