import {Zenith,HeliosPress,load,familiar,variants,modes} from './setup.js'
import {panel} from './panel.js'
import {pick} from './fit.js'
const local=load('local')
const choose=(p,x)=>p?p.arms[pick(p.tree,x)]:null
const panels={
 primary:[2009340000,40,Zenith,familiar],
 transfer:[2009350000,8,Zenith,variants],
 helios:[2009360000,25,HeliosPress,familiar],
}
for(const id of process.argv.slice(2)){
 const arms=[null,local]
 panel(id,...panels[id],modes,arms,choose)
}
