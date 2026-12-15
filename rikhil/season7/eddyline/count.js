import {read} from '../../season6/common.js'
const load=k=>read('season7/eddyline/'+k+'.json')
const all=load('probe').map(r=>r.out)
for(const id of ['screen',...Array.from({length:16},(_,i)=>'round'+i),'first','credit','primary','transfer','helios',...process.argv.slice(2)]){
 const out=load(id).rows.flatMap(r=>r.out)
 console.log(id,out.length,out.reduce((s,r)=>s+r[1],0))
 all.push(...out)
}
console.log('Overall',all.length,all.reduce((s,r)=>s+r[1],0))
