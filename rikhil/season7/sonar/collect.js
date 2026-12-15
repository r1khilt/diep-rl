import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {Polar,roster,modes} from '../facets/panel.js'
import {play} from './games.js'
const n=Number(process.argv[2]??5)
assert.ok(Number.isSafeInteger(n)&&n>=1&&n<=500)
const aim=['Ranger','Assassin','OctoTank','TripleTwin']
const jobs=[],examples=[]
let seed=1420000000
for(const enemy of [...aim,'Triplet','Booster','AutoGunner','Auto5'])
 for(const condition of modes)for(let j=0;j<n;j++,seed++)
 for(const seat of [0,1])jobs.push({seed,seat,enemy,condition,actor:'logger'})
const usage=await play({logger:{...Polar,sonar:{record:true}}},roster,180,jobs,
 (g,i)=>{examples[i]={y:+aim.includes(g.enemy),rows:g.sample}})
console.log(usage)
save('runs/s7/sonar-data.json',{usage,n,examples})
