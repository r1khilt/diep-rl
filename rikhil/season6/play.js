import {duel} from './duel.js'
import {fixed,read} from './common.js'
const [seed='8300000',opponent='Vanguard',condition='standard',seat='0',seconds='60']=process.argv.slice(2)
const weights={...fixed,Tempo:read('models/tempo.json'),Base:read('models/tempo-base.json')}
if(!Object.hasOwn(weights,opponent)) throw Error('Choose '+Object.keys(weights).join(', '))
if(!['0','1'].includes(seat)||!Number.isInteger(+seconds)||+seconds<1||+seconds>600)throw Error('Expected seat 0 or 1 and duration 1–600 s')
const g=duel({seed:+seed,condition,seat:+seat,policies:[weights.Tempo,weights[opponent]],limit:+seconds*25})
console.log('Level 45 · seed',seed,condition,'· Tempo in seat',+seat+1,'·',g.ticks/25,'s')
console.table(g.hp.map((hp,i)=>({player:i?opponent:'Tempo',hp:Math.round(hp),damageTaken:Math.round(g.hurt[i])})))
console.log(g.timeout?'Time limit · draw':g.result===0?'Double knockout':g.result>0?'First player won':'Second player won')
