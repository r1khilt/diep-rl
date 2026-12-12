import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { rng } from '../sim/engine.js'
import { farmSpace } from './progression.js'
import { withPool } from './pool.js'

const dir = process.argv[2] ?? 'runs/penta'
mkdirSync(dir, { recursive: true })
const combat = JSON.parse(readFileSync(dir + '/checkpoint.json')).mu
const rand = rng(73018)
const byKey = fn => Object.fromEntries(Object.entries(farmSpace).map(([k,v]) => [k,fn(k,v)]))
const normal = () => Math.cos(2*Math.PI*rand())*Math.sqrt(-2*Math.log(1-rand()))
let mu = byKey((k,v) => v[0])
const state = { games:0, ticks:0, history:[mu], combat }
const value = p => Math.log1p(p.score/100) + .6*p.hp + .04*Math.min(20,p.cells) + Number(p.alive)
await withPool(async play => {
  for(let g=0; g<10; g++) {
    const candidates = [mu, ...Array.from({ length:11 }, () => byKey((k,[,sd,min,max]) =>
      Math.min(max,Math.max(min,mu[k]+sd*normal()*(1-.06*g)))))]
    const jobs = candidates.flatMap(farm => [0,1,2,3].map(i => {
      const hero = { farm, combat }
      const opponent = { farm:state.history[i<2?g:Math.floor(g/2)], combat }
      const options = { seed:30000+g*4+i, side:7000, shapes:100 }
      return ['farm', options, i%2 ? [opponent,hero] : [hero,opponent], 1050]
    }))
    const results = await play(jobs)
    const ranked = candidates.map((farm,j) => {
      const batch = results.slice(j*4,j*4+4)
      const total = batch.reduce((sum,{players},i) =>
        sum + value(players[i%2]) - .35*value(players[1-i%2]),0)
      return {farm,total}
    }).sort((a,b) => b.total-a.total)
    mu = byKey(k => .3*mu[k] + .7*ranked.slice(0,4).reduce((sum,r)=>sum+r.farm[k],0)/4)
    state.history.push(mu)
    state.games += results.length
    state.ticks += results.reduce((n,r)=>n+r.ticks,0)
    writeFileSync(dir+'/farm.json',JSON.stringify(state))
    console.log(g+1,state.games, state.ticks, ranked[0].total.toFixed(2))
  }
})
