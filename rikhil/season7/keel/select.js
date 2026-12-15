import {read} from '../../season6/common.js'
import {screen} from './pool.js'
export const base={n:16,enemies:['Quay','Pincer'],limit:1100}
export const settings={
  full:{...base,seed:1360100000,conditions:['standard','open','arena']},
  broken:{...base,seed:1360200000,conditions:['lag','jitter','burst']}
}
export const load=name=>read('season7/keel/'+name+'.json')
export function leaders(panel){
  return Object.keys(panel.results).filter(k=>k!=='Bastion'&&k!=='Return')
    .sort((a,b)=>panel.results[b].summary.value-panel.results[a].summary.value)
}
export function winner(panel){
  return panel.configs[leaders(panel)[0]]
}
export function shortlist(branch){
  if(branch==='full'){
    const a=load('charge')
    return {Bastion:null,...Object.fromEntries(leaders(a).slice(0,3).map(k=>[k,a.configs[k]]))}
  }
  if(branch!=='broken')throw Error('Choose full or broken')
  const q=winner(load('full')),b=load('gaps')
  return {Return:{...q,mixed:{off:true}},
    ...Object.fromEntries(leaders(b).slice(0,3).map(k=>[k,{...q,mixed:b.configs[k].mixed}]))}
}
if(import.meta.main){
  const branch=process.argv[2]
  if(branch==='model')console.log(JSON.stringify(winner(load('broken'))))
  else console.log(JSON.stringify(await screen(settings[branch],shortlist(branch))))
}
