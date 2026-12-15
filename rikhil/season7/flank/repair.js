import {read} from '../../season6/common.js'
import {native} from './native.js'
import {Flank} from './lock.js'
import {Quay} from './box.js'
import {describe} from './arena.js'
const Reset=read('season7/flank/measured.json').results[0].player
const Direct={...Flank,flank:{...Flank.flank,box:{calibrated:true,continuous:true}}}
if(process.argv[2]==='model'){
  console.log(JSON.stringify(Direct))
}else{
  const roster={Quay,Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
  const seed=1031000000,n=32
  const result=await native({Flank,Reset,Direct},roster,seed,n,1500)
  function rows(r){
    return r.outcomes.map((result,i)=>({result,seed:seed+Math.floor(i/2)%n,seat:i%2,
      condition:'native',enemy:Object.keys(roster)[Math.floor(i/(n*2))]}))
  }
  const [a,b,c]=result.results.map(rows)
  for(const [name,candidate,base] of [['Reset',b,a],['Direct',c,a],['DirectVsReset',c,b]]){
    result[name]=Object.fromEntries(Object.entries(describe(candidate,base)).map(([k,v])=>[k,v.delta]))
    console.error(name,result[name].total)
  }
  console.log(JSON.stringify(result))
}
