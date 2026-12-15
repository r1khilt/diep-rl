import {read} from '../../season6/common.js'
const load=id=>read('season7/ray/'+id+'.json')
const results=[...load('fit').games.map(q=>q[1]),...load('probe').map(r=>r.out)]
for(const id of ['screen','travel','guide','focus','chase','primary','transfer',...process.argv.slice(2)]){
 const {rows}=load(id)
 const games=rows.flatMap(r=>r.out)
 console.log(id,games.length,games.reduce((s,r)=>s+r[1],0))
 results.push(...games)
}
console.log('all',results.length,results.reduce((s,r)=>s+r[1],0))
