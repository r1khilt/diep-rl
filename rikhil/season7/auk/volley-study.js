import {compareGuard} from './guard-study.js'
import {createVolleyAuk} from './volley-gate.js'
import {difficult,rivals,draw,others} from './verify.js'
import {modes} from '../polar/bench.js'
import {targets,run} from './games.js'
if(import.meta.main){
 const all=Object.keys(modes)
 check('volley-other',others,1947500000,['center','sampled','burst','physics','far'],2,createVolleyAuk)
 check('volley-fixed',targets,1947600000,all,12,createVolleyAuk)
 const pool=rivals(1947700000)
 const screen=run('volley-screen',{Haven2:null},pool,1947710000,difficult,3,1400)
 check('volley-hard',draw(screen,pool),1947800000,all,4,createVolleyAuk)
}
import {file} from './games.js'
import {read,save} from '../../season6/common.js'
import {cost} from './cost.js'
function check(name,...args){
 compareGuard(name,...args)
 save(file(name),{...read(file(name)),guard:'volley'})
}
if(import.meta.main)save(file('volley-cost'),cost('volley-',createVolleyAuk))
