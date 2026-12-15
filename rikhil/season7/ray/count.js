import {read} from '../../season6/common.js'
const load=id=>read('season7/ray/'+id+'.json')
export function ledger(pairs=['pair/screen','pair/confirm','pair/cross'],verbose=false){
  const results=[...load('fit').games.map(q=>q[1]),...load('probe').map(r=>r.out)]
  for(const id of ['screen','travel','guide','focus','chase','primary','transfer',...pairs]){
    const games=load(id).rows.flatMap(r=>r.out)
    if(verbose)console.log(id,games.length,games.reduce((s,r)=>s+r[1],0))
    results.push(...games)
  }
  return {jobs:results.length,ticks:results.reduce((s,r)=>s+r[1],0)}
}
if(import.meta.main){
  const {jobs,ticks}=ledger(process.argv.slice(2),true)
  console.log('all',jobs,ticks)
}
