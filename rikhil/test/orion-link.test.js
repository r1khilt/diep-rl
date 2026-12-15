import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraLink} from '../arena/link.js'
import {createDuel,createEpisode,capture,packets} from '../sim/episode.js'
import {stress,lossMask} from '../season7/transfer/stress.js'
import {soloFeeds} from '../season7/orion/feeds.js'
import {modes,match} from '../season7/polar/bench.js'
import {read} from '../season6/common.js'
const v=read('models/vortex.json'),h=read('models/haven2.json')
const action=(t,j)=>({dx:Math.floor(t/20+j)%3-1,dy:j?1:-1,fire:t%7!==2,
  aimX:Math.cos(.35*t+j),aimY:.7*Math.sin(.35*t+j)})

test('Each seat keeps its own frozen input and camera queues and rejects invalid timing',()=>{
  const settings=[{viewTicks:2,inputTicks:3},{}]
  const p={shapes:0,seed:1792698000,players:2,seatTiming:settings}
  const game=createEpisode(p)
  assert.equal(game.observe()[0],null)
  assert.equal(game.observe()[1].tick,0)
  settings[0].viewTicks=0
  assert.equal(game.profile.seatTiming[0].viewTicks,2)
  assert.ok(Object.isFrozen(game.profile.seatTiming)&&game.profile.seatTiming.every(Object.isFrozen))
  for(let t=0;t<10;t++){
    const f=game.step([{dx:1},{dx:1}])
    const r=game.audit()
    assert.equal(f[0]?.tick,t? t-1 : undefined)
    assert.equal(f[1].tick,t+1)
    assert.equal(r[0].flags>0,t>=5)
    assert.equal(r[1].flags>0,true)
  }
  for(const seatTiming of [true,[],[{},null],[{},{} ,{}],new Array(2),[[],{}],[{flags:10},{}],
    [{viewTicks:'3'},{}],[{inputTicks:null},{}],[{inputTicks:-1},{}],[{jitterTicks:51},{}]])
    assert.throws(()=>createEpisode({...p,seatTiming}))
})

test('Delayed actions match the arena packet queue on every tick in either physical seat',()=>{
  // Send the local arena link bytes directly into a separate deterministic
  // server. A delayed mouse position must retain its original camera.
  for(const seat of [0,1])for(const [stride,delay,loss] of [[1,0],[2,1],[2,5],[2,8],[1,4,.2]]){
    const p={seed:1792698100+seat*10+delay,side:3000}
    const seatTiming=[{},{}]
    seatTiming[seat]={inputTicks:delay}
    const native=createDuel({...p,seatTiming},'arena'),direct=createDuel(p,'arena')
    const {e,clients}=direct.server(),c=clients[seat]
    const mask=()=>loss?lossMask(p.seed,seat,{burst:1,drop:loss}):undefined
    const link=cameraLink(stride,delay,mask()),skip=mask()
    for(let t=0;t<72;t++){
      const moves=[action(t,0),action(t,1)]
      const server=moves.slice()
      server[seat]=null
      link(t,()=>packets(e,moves[seat],capture(c,t,e)),bytes=>c.onMessage(bytes.buffer,true))
      if(skip?.(t)||t%stride)moves[seat]=null
      assert.deepEqual(native.step(moves),direct.step(server))
      assert.deepEqual(native.audit(),direct.audit())
    }
  }
})

test('Equal per-seat overrides preserve the old jitter path and the handicap follows the player',()=>{
  const policies=[v,h]
  for(const seat of [0,1]){
    const seed=1792698200+seat
    const p={seed,policies,seat,limit:112}
    const g=stress({...p,...modes.burst})
    assert.deepEqual(g,stress({...p,...modes.burst,rivalTransport:modes.burst.transport}))
    const a=stress({...p,...soloFeeds.arenaFive})
    assert.equal(a.channels[0].used,Math.ceil(a.ticks/2))
    assert.equal(a.channels[1].used,a.ticks)
    const b=stress({...p,...soloFeeds.soloBurst})
    assert.equal(b.channels[1].used,b.ticks)
    assert.equal(b.channels[1].ageSum,0)
    assert.ok(b.channels[0].ageSum>0&&b.channels[0].used<b.ticks)
    const row=match({players:{V:v},bench:{H:h},limit:112},{seed,seat,condition:'arenaFive',enemy:'H'},'V')
    assert.deepEqual(row,[a.result,a.ticks,+a.timeout,...a.hp])
    assert.throws(()=>stress({...p,rivalTransport:{fast:true}}))
  }
})
