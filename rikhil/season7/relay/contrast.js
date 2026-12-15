import assert from 'node:assert/strict'
import {table} from '../polar/paired.js'
import {unpackPanel} from './evaluate.js'

export const variants=['both','mlp','attention','gru']
const prefix={both:'Both',mlp:'Scalar',gru:'Memory',attention:'Objects'}
export function compare(stage='dev'){
  const base=unpackPanel(stage)
  const {spec,games}=base
  const players={...spec.players}
  const variantsByRule={}
  for(const rule of ['Myopic','Fitted','Direct'])variantsByRule[rule]={}
  for(const v of variants){
    const data=v==='both'?base:unpackPanel(stage,v)
    for(const k of ['Pilot','Rapid','Delay'])assert.deepEqual(data.games[k],games[k])
    for(const rule in variantsByRule){
      variantsByRule[rule][v]=data.games[rule]
      if(v!=='both'){
        const k=prefix[v]+rule
        games[k]=data.games[rule]
        players[k]=data.spec.players[rule]
      }
    }
  }
  return {...base,spec:{...spec,players},variantsByRule}
}
if(import.meta.main){
  const {spec,games}=compare(process.argv[2])
  const pct=x=>(100*x).toFixed(3)
  for(const [k,v] of Object.entries(games)){
    const {after:a,delta:d,grid}=table(v,games.Rapid,spec.seed,false)
    const vs=table(v,games.Pilot,spec.seed,false).delta
    const picks=Array(7).fill(0)
    for(const g of v)picks[g.pick]++
    console.log(k,[a.w,a.l,a.d].join('/'),...[a.mean,d.mean,d.lo,d.hi,vs.mean,vs.lo,vs.hi].map(pct),
      picks.join('/'),'W to L',grid[2][0],'L to W',grid[0][2])
  }
}
