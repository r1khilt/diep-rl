// Optional read-only comparison against the sibling simulator. Both
// sensors inspect one local world, so physics and policies cannot drift.
import {createRequire} from 'node:module'
import {isDeepStrictEqual as equal} from 'node:util'
import {compileAway} from '../away.js'
import {read} from '../../season6/common.js'
import {route} from '../builds.js'
import {rng} from '../../sim/engine.js'
import {duelStats} from '../../sim/episode.js'
import {input,view} from './pair.js'
import {room} from './headless.js'

const require=createRequire(new URL('../../diepcustom/package.json',import.meta.url))
const mod={exports:{}},math=Object.assign(Object.create(Math),{random:rng(910000001)})
new Function('module','exports','require','Math',compileAway())(mod,mod.exports,require,math)
const {HeadlessEnv,captureFor,toInputs}=mod.exports

function compare(file){
  const weights=read(file)
  const result={file,frames:0,metadata:0,different:0,missingOlder:0,visibleNew:0,reorderedOnly:0,localOnly:{},nativeOnly:{}}
  for(let seed=910000001;seed<=910000004;seed++){
    const a=room(seed,weights)
    a.step()
    for(let t=0;t<=150&&a.inspect().round;t++){
      for(const [seat,c] of a.clients.entries()){
        const tank=c.camera.cameraData.values.player
        const player={camera:c.camera,tank,isAlive:()=>!!tank.hash&&!tank.deletionAnimation&&tank.healthData.values.health>0}
        const {entities:left,...local}=view(a.e,c,t)
        const {entities:right,...native}=captureFor(a.game,player,t).frame
        result.frames++
        if(!equal(local,native))result.metadata++
        // Partition the same visible world by object identity, then
        // re-run the native sensor on each subset, preserving object IDs.
        const {inner,lastId}=a.game.entities
        const subset=test=>{
          const selected=inner.slice(0,lastId+1).map(o=>o&&test(o)?o:null)
          return captureFor({entities:{inner:selected,lastId}},player,t).frame.entities
        }
        const visible=new Set(c.camera.view)
        const fresh=o=>o.spawnTick===a.game.tick
        result.missingOlder+=subset(o=>!visible.has(o)&&!fresh(o)).length
        result.visibleNew+=subset(o=>visible.has(o)&&fresh(o)).length
        if(equal(left,right))continue
        result.different++
        // Count an object repeated twice as two instances. Both sensors
        // construct plain objects with the same field order.
        const diff=new Map()
        function add(objects,sign){
          for(const o of objects){
            const key=JSON.stringify(o)
            diff.set(key,(diff.get(key)??0)+sign)
          }
        }
        add(left,1)
        add(right,-1)
        const changed=[]
        for(const [key,n] of diff)if(n){
          const counts=n>0?result.localOnly:result.nativeOnly
          const o=JSON.parse(key)
          counts[o.radius]=(counts[o.radius]??0)+Math.abs(n)
          changed.push({o,n})
        }
        if(!changed.length)result.reorderedOnly++
        else result.first??={seed,t,seat,changed}
      }
      if(t<150)a.step(input(t))
    }
  }
  return result
}

function timing(delay){
  math.random=rng(911000001)
  const env=new HeadlessEnv({
    mode:'duel',num_games:1,slots_per_game:2,learner_slots:1,frame_skip:2,max_game_ticks:100,
    agent_path:route(14).slice(1),agent_build:duelStats.toReversed().join('/'),
    agent_priority:['move','reload','damage','pen','body','maxhp','bspeed','regen'],
    mask_class_ids:[],class_dropout:0,p_scripted:1,bot_skill:[1,1],obs_noise:0,obs_drop:0,dr_scale:0,
    arena_size:[5000,5000],shapes:[0,0],spawn_dist:[1000,1000],latency_ticks:[delay,delay],
    fast_build_frac:0,opponent_tanks:[14]
  })
  try{
    env.resetAll()
    const inst=env.games[0],game=inst.game,slot=inst.slots[0]
    const x=slot.player.tank.positionData.values.x,record={delay,sampled:[]}
    for(const [i,s] of inst.slots.entries()){
      s.ext=null
      s.controller=1
      s.brain={decide(){
        const t=game.tick-inst.startTick
        const observation=captureFor(game,s.player,t)
        if(!i)record.sampled.push(t)
        return toInputs(observation,{dx:i?0:1,aimX:.34,aimY:.13,fire:false})
      }}
    }
    const step=game.step.bind(game)
    game.step=callback=>{
      step(callback)
      const t=game.tick-inst.startTick
      if(slot.cur?.mx){
        record.applied??=t
        record.aim??=slot.player.inputs.mouse.x
        record.float32Aim??=Math.fround(record.aim)
      }
      if(slot.player.tank.positionData.values.x!==x)record.moved??=t
    }
    for(let k=0;k<4;k++)env.step(new Int32Array(6))
    return record
  }finally{
    env.games[0]?.game.dispose()
  }
}

console.log(JSON.stringify({timing:[0,2].map(timing),camera:[
  'models/kestrel.json','models/orbit.json','models/atlas.json','season7/citadel/adaptive.json'
].map(compare)},null,2))
