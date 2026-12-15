import {run,file,targets} from './games.js'
import {read} from '../../season6/common.js'
import {modes} from './scout.js'
import {rivals} from '../orrery/recipe.js'
export function trials(){
 const weights=read(file('weights'))
 const players={Variable:null,Learned:{weights},Momentum:{momentum:true},Close:{drive:1.4},Open:{drive:-1.4},Combo:{weights,drive:1.4}}
 const bench=rivals(Object.keys(targets),1990200000,3,true,targets)
 return run('trials',players,bench,1990210000,modes,2)
}
if(import.meta.main)trials()
