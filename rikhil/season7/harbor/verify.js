// Verify activation on a clean clock and measure risky timing changes by
// replaying the strict policy as a shadow on the delivered camera stream.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {read} from '../../season6/common.js'
import {receiver} from '../transfer/stress.js'
import {options} from '../../season6/duel.js'
import {isDeepStrictEqual as same} from 'node:util'
const local=read('season7/harbor/local.json'),strict=read('season7/harbor/strict.json')
const base=read('models/summit.json')
const rivals=[read('season7/formation/local.json'),read('season7/citadel/local.json')]
const make=duelWorker()
const seed=928300000,n=6
const profiles={clean:{},sampled:{inputTicks:2,stride:2},view:{viewTicks:2},
  fixed:{inputTicks:2,viewTicks:2},burst:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}}
const results={}
for(const [profile,transport] of Object.entries(profiles)){
  let changed=0,frames=0,uses=0,opens=0
  for(let i=0;i<n;i++)for(const rival of rivals)for(const seat of [0,1]){
    const order=a=>seat?a.toReversed():a
    const {inputTicks=0,viewTicks=0,jitterTicks=0}=transport
    const settings={...options(seed+i,'danny'),inputTicks,viewTicks,jitterTicks}
    const primary=profile==='clean'?local:base
    const game=make(settings,'spread',order([primary.build,rival.build]))
    const shadow=createAgent(strict,settings.side),actor=createAgent(primary,settings.side),reference=createAgent(base,settings.side)
    let changes=0,active=false
    const peers=order([f=>{
      const a=actor(f),b=shadow(f)
      if(!same(a,b))changes++
      if(!same(b,reference(f))){active=true;uses++}
      frames++
      return a
    },createAgent(rival,settings.side)]).map((bot,j)=>receiver(bot,seed+i,j,transport))
    let f=game.observe()
    for(let t=0;t<110&&game.audit().every(g=>g.health>0);t++)f=game.step(peers.map((peer,j)=>peer.sample(f[j],t)))
    if(changes)changed++
    if(active)opens++
  }
  results[profile]={games:n*4,changed,frames,uses,opens}
  console.error(profile,results[profile])
}
assert.equal(results.clean.changed,0)
assert.equal(results.fixed.changed+results.view.changed+results.sampled.changed,0)
console.log(JSON.stringify({seed,n,profiles,results}))
