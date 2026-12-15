import {save} from '../../season6/common.js'
import {Solstice} from '../solstice/recipe.js'
import {learn} from './diagnose.js'
export const configs={smoke:[1500100000,12],pilot:[1500200000,144],cloud:[1501000000,2304]}
export function config(stage){
 const [seed,n]=configs[stage]
 return {seed,n,conditions:['standard','arena','physics'],limit:196,bench:learn,
   players:Object.fromEntries([0,1,2,3].map(id=>['b'+id,{...Solstice,helix:{id}}]))}
}
if(import.meta.main)for(const stage of Object.keys(configs))save('runs/s7/helixmove-'+stage+'-in.json',config(stage))
