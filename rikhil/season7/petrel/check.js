import {read} from '../../season6/common.js'
import {file,mutate,targets,run} from './game.js'
const Petrel=read(file('model'))
const arms={Vortex:null,Frozen:{frozen:true},Petrel}
run('odd',arms,2144100000,3,mutate(targets,2144110000,3),['lag1','lag3','lag5','thin'])
run('unfamiliar',arms,2144120000,3,mutate(targets,2144130000,2),['nearOdd','mid','displaced','lag9'])
run('even',arms,2144140000,2,mutate(targets,2144150000,2),['half','sampled','slowHalf','lag6','lag8'])
