import {read} from '../../season6/common.js'
import {file,targets,mutate,subset,run,Vortex} from './game.js'
const Petrel=read(file('model'))
const arms={Vortex:null,Frozen:{frozen:true},Petrel}
run('burst',{...arms,NoTree:{noTree:true}},2144200000,4,mutate(targets,2144210000,3),['burst'])
run('irregular',arms,2144220000,2,mutate(targets,2144230000,2),['slowIn','fastIn','asym','sparseIn','dropGap','slower'])
const foes={...subset(['Rocketeer','Factory','GunnerTrapper','Overlord','Hunter','Sprayer','Gunner','Booster','Fighter','OctoTank','TripleTwin','Ranger']),Mirror:Vortex}
run('outside',{Vortex:null,Petrel},2144240000,2,foes,['lag1','thin','lag5','sampled'])
