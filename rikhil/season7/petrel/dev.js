import {run,mutate,targets} from './game.js'
import {initial} from './index.js'
const arms={Vortex:null,Frozen:{frozen:true},Guard:initial}
run('dev',arms,2144010000,3,mutate(targets,2144020000,2),['burst','sampled','slower','slowIn','thin','faster'])
