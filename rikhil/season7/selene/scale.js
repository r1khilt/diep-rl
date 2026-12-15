import {read} from '../../season6/common.js'
import {trainingLines} from '../sundial/pressure.js'
import {Lumen} from '../lumen/recipe.js'
import {equip} from './index.js'

export const Vortex=read('models/vortex.json')
export const Selene=equip(Vortex),Press=equip(Vortex,{pressure:true}),Fixed=equip(Vortex,{fixed:true})
export const Layer=equip(Lumen),LayerPress=equip(Lumen,{pressure:true}),LayerMove=equip(Lumen,{pass:true,pressure:true})
export const Direct=equip(Vortex,{direct:true}),Straight=equip(Vortex,{straight:true})
const lines=trainingLines()
const all=Object.fromEntries(Object.entries(lines).filter(([,w])=>w.build.tank===42))
const held=Object.fromEntries(Object.entries(all).filter((_,i)=>i%2===1))
const odd=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
const even=['half','sampled','near','far','lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const make=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  rivals:make(1799600000,12,all,odd,{Vortex,Lumen,Selene,Layer,Press,LayerPress}),
  wings:make(1799610000,20,held,odd,{Vortex,Straight,Direct,Fixed,Selene,Press}),
  duel:make(1799620000,28,{Vortex,Lumen,Selene,Layer,Press,LayerPress},odd,{Vortex,Lumen,Selene,Layer,Press,LayerPress,LayerMove}),
  guard:make(1799630000,2,lines,[...even,'burst','uneven','center'],{Vortex,Lumen,Selene,Layer,LayerPress}),
  field:make(1799640000,4,lines,odd,{Vortex,Lumen,Selene,Layer,LayerPress})
}
