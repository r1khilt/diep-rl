import {read} from '../../season6/common.js'
import {run,file} from './games.js'
import {targets,dev} from './field.js'
export function variants(){
 const {w}=read(file('weights'))
 const flip={aim:true,reflect:true,w}
 return {Variable:null,Mirror:flip,Loose:{...flip,radius:130,threshold:.05},
  Clear:{...flip,invert:true},NoModel:{aim:true,reflect:true},
  Rush:{route:true,cut:0,drive:3,min:420},Finish:{route:true,cut:0,drive:3,max:275}}
}
if(import.meta.main)run('secondary',variants(),targets,2030030000,dev,5)
