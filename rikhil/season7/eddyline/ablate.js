import {load,Zenith,modes,familiar} from './setup.js'
import {panel} from './panel.js'
const model=load('local')
if(model.tree.arm!==2)throw Error('Eddyline optimum changed')
const p=model.arms[2]
panel('ablate',2009370000,15,Zenith,familiar,modes,[null,p,
 {...p,inward:0},{...p,lead:0},{...p,end:126},{...p,trust:0},model.arms[1]])
