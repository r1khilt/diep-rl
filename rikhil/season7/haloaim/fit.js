import {read,save} from '../../season6/common.js'
import {models,trial} from './run.js'
import {rank} from './train.js'

export function pool(selected){
 const learned={...selected,steer:false,track:true}
 return {selected,learned,follow:{...learned,recover:true},
   early:{...learned,recover:true,delay:4},track:{track:true,recover:true},
   arc:{track:true,recover:true,avoid:12,slide:1.6,turn:21,delay:3,margin:22}}
}
if(import.meta.main){
 const pop=pool(read('runs/s7/haloaim-selection.json').selected)
 const data=await trial({seed:1480400000,n:6,players:models(pop)})
 const ranking=rank(data)
 const selected=pop[ranking[0].id]
 console.log(ranking,selected)
 save('runs/s7/haloaim-fit.json',{pop,data,ranking,selected})
}
