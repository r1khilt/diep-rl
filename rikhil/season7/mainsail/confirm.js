import {read} from '../../season6/common.js'
import {Solstice} from '../solstice/recipe.js'
import {run,screen,modes,eq} from './run.js'
const model=k=>read('season7/'+k+'/local.json')
export const field={Equinox:eq,Solstice,SextantGRU:read('models/sextantgru.json'),Orbitals:model('orbitals'),Intercept:model('intercept')}
export const frozen={Baseline:null,Brake:screen.Brake,Resist:screen.Resist}
export const held=[...modes,'lag']
if(import.meta.main){
 const stage=process.argv[2]??'confirm'
 if(stage==='confirm')await run(stage,frozen,1591000000,5,1500,field,held)
 else if(stage==='large')await run(stage,frozen,1592000000,64,1500,field,held)
 else throw Error('Unknown stage')
}
