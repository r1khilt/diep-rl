import {load,report,unpack} from './fit.js'
import {accept} from './index.js'
import {settings} from './confirm.js'
export function guards(learned){
  const clear=high=>({feature:0,cut:0,low:{keep:true},high})
  return {Clear:clear({keep:false}),Guarded:clear(learned),Learned:learned}
}
export function examine(data,choice){
  const rows=unpack(data,settings)
  const {Clear,Guarded}=guards(choice)
  return Object.fromEntries(Object.entries({Clear,Guarded}).map(([key,tree])=>
    [key,report(rows,r=>accept(tree,r.x),settings.seed)]))
}
if(import.meta.main)console.log(JSON.stringify(guards(load('selection').tree)))
