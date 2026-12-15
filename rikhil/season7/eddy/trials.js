import {read} from '../../season6/common.js'
import {file,run} from './games.js'
import {targets,dev} from './field.js'
export function arms(){
 const {w}=read(file('weights'))
 const aim={aim:true,w},route={route:true}
 return {Variable:null,Velocity:{aim:true},Forecast:aim,Cover:{...aim,cover:true},Late:{...aim,min:400},
  Cut:route,Dash:{...route,cut:0,drive:2},Both:{...aim,...route,cover:true}}
}
if(import.meta.main)run('trials',arms(),targets,2030020000,dev,4)
