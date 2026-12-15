import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {createHash} from 'node:crypto'
const source=read('runs/s7/'+(process.argv[2]||'reproduction')+'.json')
const model=source.archive[2]
if(!model||source.seed!==26000000||source.iter<204)throw Error('Expected the third Pioneer checkpoint at update 204')
const reference=process.argv[3]??(process.arch==='arm64'?'pioneer-arm64':'pioneer')
if(!['pioneer','pioneer-arm64'].includes(reference))throw Error('Unknown reference architecture')
const ref=read('models/'+reference+'.json')
if(ref.brain.weights.length!==model.brain.weights.length)throw Error('Wrong network shape')
const error=Math.max(...ref.brain.weights.map((v,i)=>Math.abs(v-model.brain.weights[i])))
let different=0
for(const id of ['orbit','prism','tempo','talon','snow','sieve']){
 const enemy=read('models/'+id+'.json')
 for(const seat of [0,1])for(let i=0;i<6;i++){
  const run=p=>duel({seed:59800000+i,seat,policies:[p,enemy]})
  const a=run(ref),b=run(model)
  if(a.result!==b.result||a.ticks!==b.ticks)different++
 }
}
console.log('Comparison',reference,'weights digest',createHash('sha256').update(JSON.stringify(model.brain.weights)).digest('hex'))
console.log('Max weight difference',error,'changed outcomes or durations in 72 games',different)
if(different||!(error<=1e-5))process.exitCode=1
