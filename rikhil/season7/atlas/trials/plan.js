import {actors,schedule} from '../evaluate.js'
import {read,save} from '../../../season6/common.js'
import {opponents} from '../../league.js'
export const stages={pilot:[1470000000,1],confirm:[1471000000,24]}
export const dir='season7/atlas/trials/'
export function config(){
  const players=read(dir+'players.json')
  const bench={Aurora:read('models/aurora.json'),Facets:read('models/facets.json')}
  for(const id of ['Overlord','Factory','Spread','Ranger'])bench[id]=opponents[id]
  return {players,bench,modes:schedule.modes,detail:true}
}
if(import.meta.main){
  if(process.argv[2]==='export'){
    save(dir+'players.json',Object.assign({},...[8,0,1,2].map(actors)))
    process.exit(0)
  }
  const stage=process.argv[2], [seed,n]=stages[stage]
  const name='atlas-trial-'+stage,file='runs/s7/'+name+'-in.json'
  save(file,config())
  console.log('S4_MAX_WORKERS=1 node season7/cross.js',name,file,seed,n,schedule.limit)
}
