import {run,targets,mutate} from './game.js'
const arms={Vortex:null,Frozen:{frozen:true},Align:{align:true}}
run('phase',arms,2144030000,3,mutate(targets,2144040000,2),['thin','slowHalf','lag1','lag3','lag5','sampled'])
