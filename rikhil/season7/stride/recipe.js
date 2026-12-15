import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {conditions} from '../gyre/recipe.js'
import {pair,Dual5} from '../gyre/paired.js'
import {panels as mirrors} from '../gyre/cross.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5,Rapid7,equip} from '../sundial/speed.js'
import {prototypes} from '../estuary/field.js'
import {trainingLines} from '../sundial/pressure.js'

export function policy(part,phase=0,speed=5){
  const w=pair()
  assert.ok(w.prismarc.experts.Gyrehalf&&w.prismarc.experts.Gyreregular)
  return equip({...w,prismarc:{...w.prismarc,stride:{part,phase}}},speed)
}
const Even=policy('both'),Odd=policy('both',1)
const Motion=policy('motion'),Aim=policy('aim'),Continuous=policy('continuous')
const candidates={Rapid5,Dual5,Even,Odd,Motion,Aim,Continuous}
const ref={Haven2,Rapid5,Rapid7,Armor:prototypes.Armor}
const rivals=mirrors.gearpool.bench
const trained=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const trial=(seed,n,bench,players=candidates,settings=conditions.regular)=>({seed,n,bench,players,conditions:settings,limit:1500})
export const panels={
  first:trial(1769100000,2,ref,candidates,['center','open','clean']),
  rivals:trial(1769200000,6,rivals),
  trained:trial(1769300000,5,trained),
  control:trial(1769400000,2,ref,{Dual5,Even,Continuous},[...conditions.half,...conditions.gaps])
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const c=panels[k],g=check(c,read('season7/stride/'+k+'.json'))
    for(const [id,r] of Object.entries(g)){
      const {after:a,delta:d,tickChanges,grid}=table(r,g.Dual5,c.seed,false)
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),tickChanges,JSON.stringify(grid))
    }
  }
  else await experiment('stride',panels)
}
