// Use challenge.js first to materialize the reference Sieve/Lake profiles.
// The optional field roster adds specialist opponents when available.
import {read,save} from '../../season6/common.js'
const [field='-',tuneBreaker='both',label='striker-breaker',reference='runs/s7/striker-check.json']=process.argv.slice(2)
const {players:{sieve,lake},bench:defaults}=read(reference)
const roster=field==='-'?{}:read(field).bench
const pressure={
  beam:{lead:.26,extra:1,stack:.96,orbit:.84,margin:22,avoid:4,gap:260,turn:34},
  dance:{lead:.41,extra:1,stack:.88,gap:80,avoid:2,margin:17,orbit:.52,turn:20},
  dome:{lead:.65,stack:1,gap:180,avoid:2,margin:12,orbit:1.35,turn:16,chase:1.1},
  guard:{lead:.1,extra:3,orbit:.82,turn:14,center:.8,margin:17,avoid:3,gap:150,stack:.92}
}
function arm(w,volley,factory){
  const a=structuredClone(w)
  a.striker.breaker={volley,factory,start:480,health:.32}
  return a
}
const players={Bolt:arm(sieve),Breach:arm(lake)}
const second={chase:.94,lead:.4,avoid:.03,gap:105,extra:4}
if(tuneBreaker!=='factory')for(const [name,p] of Object.entries(pressure))players[name]=arm(sieve,p,second)
else players.Flux=arm(sieve,undefined,second)
const bench={}
const add=(k,v)=>{if(v)bench[k]=v}
if(tuneBreaker!=='volley'){
  add('Bastion',roster.Bastion)
  add('Forge',roster.Forge)
  add('Factory',roster.Factory??'Factory')
}
if(tuneBreaker!=='factory'){
  add('Prism',roster.Prism??defaults.Prism)
  add('Sparrow',roster.Sparrow??sieve)
  add('Tempo','Tempo')
  add('Sieve',sieve)
  add('Lake',lake)
}
const initial=Object.values(players)
save('runs/s7/'+label+'.json',{players,bench,focus:Object.keys(bench),initial,tuneBreaker,
  self:0,drawCost:.22,modes:['standard','arena','physics','lag','open'],detail:true})
