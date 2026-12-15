// Compare forecasts on identical command histories from a frozen policy.
// The evaluation data include neither future commands nor simulator state.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {z} from '../builds.js'
import {clock} from '../kittiwake/clock.js'
import {streams} from '../polar/cost.js'
import {trajectory} from './trajectory.js'
import {small,panels} from './recipe.js'
import {digest} from '../matched.js'
import {delayed} from '../tern/feeds.js'

const modes=['learned','history','damped','rim','free']
const configs={
  projections:{first:2007450000,bench:small,pilot:panels.first.players.VegaWide,
    feeds:['lag3','lag5','lag7','lag8','lag10','twinDelay','displaced','longView']},
  separate:{first:2007451000,bench:panels.versus.bench,pilot:panels.both.players.Vega,
    feeds:['lag4','lag6','lag9','mid','thin','longEven','nearEven']}
}
const metrics=['n','linear','corrected','square','baseSquare']
export function generate(name='projections'){
  const {first,bench,pilot,feeds}=configs[name]
  const data=streams(Object.keys(bench),first,bench,pilot,feeds)
  return {pilot:digest(pilot),bench:digest(bench),rows:data.map(({seed,enemy,mode,side,frames,ticks})=>{
    const observer=clock(),policy=createAgent(pilot,side)
    const models=modes.map(k=>trajectory(z*side/2,k))
    for(const f of frames){
      const c=observer.observe(f),a=policy(f)
      for(const m of models)m.observe(c,a)
      observer.remember(c,a)
    }
    const results=Object.fromEntries(models.map((m,i)=>[modes[i],m.metrics()]))
    return {seed,mode,enemy,ticks,frames:frames.length,results}
  })}
}
export function validate(data=read('season7/aster/projections.json'),name='projections'){
  const {first,bench,pilot,feeds}=configs[name],trials=Object.keys(bench)
  assert.equal(data.pilot,digest(pilot))
  assert.equal(data.bench,digest(bench))
  assert.equal(data.rows.length,trials.length*feeds.length)
  const totals={}
  for(const [i,r] of data.rows.entries()){
    assert.deepEqual([r.seed,r.enemy,r.mode],[first+i,trials[Math.floor(i/feeds.length)],feeds[i%feeds.length]])
    assert.ok(Number.isSafeInteger(r.ticks)&&r.ticks>0&&r.ticks<=600)
    // The stride is taken on the recipient clock. There is no command
    // before the first delayed image arrives.
    const {stride,viewTicks}=delayed[r.mode].transport
    assert.equal(r.frames,Math.ceil(r.ticks/stride)-Math.ceil(viewTicks/stride))
    assert.deepEqual(Object.keys(r.results),modes)
    let count=0
    for(const mode of modes){
      const rows=r.results[mode]
      assert.deepEqual(Object.keys(rows),Object.keys(r.results.learned))
      for(const [name,q] of Object.entries(rows)){
        assert.ok([2,4,6,8,10,12].includes(+name))
        assert.deepEqual(Object.keys(q),metrics)
        assert.ok(Number.isSafeInteger(q.n)&&q.n>0)
        const ref=r.results.learned[name]
        for(const k of ['n','linear','baseSquare'])assert.equal(q[k],ref[k])
        const s=totals[mode]??=Object.fromEntries(metrics.map(k=>[k,0]))
        for(const k of metrics){
          assert.ok(Number.isFinite(q[k])&&q[k]>=0)
          s[k]+=q[k]
        }
        if(mode==='learned')count+=q.n
      }
    }
    assert.ok(count<=r.frames)
  }
  return totals
}
if(import.meta.main){
  const [op,name='projections']=process.argv.slice(2)
  assert.ok(['run','report'].includes(op)&&Object.hasOwn(configs,name))
  const path='season7/aster/'+name+'.json'
  const data=op==='run'?generate(name):read(path)
  const totals=validate(data,name)
  if(op==='run')save(path,data)
  for(const [k,v] of Object.entries(totals))
    console.log(k,v.n,...[v.linear/v.n,v.corrected/v.n,Math.sqrt(v.baseSquare/v.n),Math.sqrt(v.square/v.n)].map(x=>x.toFixed(4)))
}
