import {compareGuard} from './guard-study.js'
import {createPairAuk} from './pair.js'
import {difficult,rivals,draw,others} from './verify.js'
import {modes} from '../polar/bench.js'
import {targets,run} from './games.js'
if(import.meta.main){
 const all=Object.keys(modes)
 compareGuard('pair-other',others,1947100000,['center','sampled','burst','physics','far'],2,createPairAuk)
 compareGuard('pair-fixed',targets,1947200000,all,12,createPairAuk)
 const pool=rivals(1947300000)
 const screen=run('pair-screen',{Haven2:null},pool,1947310000,difficult,3,1400)
 compareGuard('pair-hard',draw(screen,pool),1947400000,all,4,createPairAuk)
}
