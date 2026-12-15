import {createPairAuk} from './pair.js'
import {save} from '../../season6/common.js'
import {cost} from './cost.js'
import {createGuardedAuk} from './guard.js'
import {file} from './games.js'
if(import.meta.main){
 const pair=process.argv.includes('--pair'),tag=pair?'pair-':'guard-'
 const result=cost(tag,pair?createPairAuk:createGuardedAuk)
 console.log(result.frames,result.median)
 save(file(tag+'cost'),result)
}
