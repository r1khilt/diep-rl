import {read,save} from '../../season6/common.js'
export function config(seed,starts,limit){
 const w=k=>read('season7/'+k+'.json'),model=k=>read('models/'+k+'.json')
 const pilot=model('northstar')
 return {version:1,seed,starts,limit,pilot,
   train:{Northstar:pilot,Tidal:model('tidal'),Still:w('breakwater/safe-still'),Cover:w('phase/cover')},
   held:{Flow:w('undertow/flow'),Duelist:w('duelist/local'),Flip:w('adapt/flip'),Echo:model('echo')},
   modes:['half','short','jitter','burst']}
}
if(import.meta.main){
 const [name,seed,starts,limit]=process.argv.slice(2)
 if(!/^squint-[a-z0-9-]+$/.test(name))throw Error('Bad filename')
 save('runs/s7/'+name+'.json',config(+seed,+starts,+limit))
}
