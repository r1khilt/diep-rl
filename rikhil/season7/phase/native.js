// Two camera policies in the sibling simulator. Keep the same arena,
// queues and sampling as away.js. Its built-in script opponent would
// otherwise replace the policy in the second slot.
import {createRequire} from 'node:module'
import {createAgent} from '../../season4/agents.js'
import {compileAway} from '../away.js'
import {route} from '../builds.js'
const require=createRequire(new URL('../../diepcustom/package.json',import.meta.url))
const stats=policy=>policy.build.stats.toReversed().join('/')
export function native(source=compileAway()){
  const mod={exports:{}},math=Object.create(Math)
  new Function('module','exports','require','Math',source)(mod,mod.exports,require,math)
  const {HeadlessEnv,captureFor,toInputs,External,AI}=mod.exports
  const actions=new Int32Array(6)
  return ({seed,seat,policies,limit=1500,inspect})=>{
    const [left,right]=seat?policies.toReversed():policies
    let state=seed
    math.random=()=>{
      state=(state+0x6d2b79f5)|0
      let z=Math.imul(state^state>>>15,state|1)
      z^=z+Math.imul(z^z>>>7,z|61)
      return ((z^z>>>14)>>>0)/4294967296
    }
    AI._aiHashCounter=0
    External.create=()=>()=>({})
    const env=new HeadlessEnv({
      mode:'duel',num_games:1,slots_per_game:2,learner_slots:1,frame_skip:2,max_game_ticks:limit,
      agent_path:route(left.build.tank).slice(1),agent_build:stats(left),
      agent_priority:['move','reload','damage','pen','body','maxhp','bspeed','regen'],
      mask_class_ids:[],class_dropout:0,p_scripted:1,bot_skill:[1,1],obs_noise:0,obs_drop:0,dr_scale:0,
      arena_size:[5000,8000],shapes:[50,130],spawn_dist:[600,2200],latency_ticks:[2,2],
      fast_build_frac:0,opponent_tanks:[right.build.tank],
      external:{module:'camera',tank:right.build.tank,build:stats(right)}
    })
    try{
      env.resetAll()
      const inst=env.games[0],game=inst.game
      const side=Math.round(game.arena.arenaData.values.rightX-game.arena.arenaData.values.leftX)
      const starts=inst.slots.map((slot,i)=>{
        const policy=i?right:left
        const actual=Array.from(slot.player.camera.cameraData.values.statLevels.values)
        if(slot.player.tank.currentTank!==policy.build.tank||actual.join()!==policy.build.stats.join()||slot.delay!==2)
          throw Error('Unexpected native loadout or latency')
        // External control would bypass native delay. Scripted control
        // reads the rounded camera once per decision and enters the queue.
        const act=createAgent(policy,side)
        slot.ext=null
        slot.controller=1
        slot.brain={decide(){
          const view=captureFor(game,slot.player,game.tick-inst.startTick)
          const action=act(view.frame)
          if(action.alternate)throw Error('Native simulator drops alternate inputs')
          inspect?.(i,view.frame,action)
          return toInputs(view,action)
        }}
        const {x,y}=slot.player.tank.positionData.values
        return [x,y]
      })
      for(let i=0;i<=limit;i+=2){
        env.step(actions)
        if(env.done[0])return {seed,seat,side,starts,condition:'native',result:(seat?-1:1)*env.info[0]||0,
          ticks:env.info[5],timeout:env.info[0]===0&&env.info[5]>=limit}
      }
      throw Error('No native result')
    }finally{
      env.games[0]?.game.dispose()
      External.create=null
    }
  }
}
