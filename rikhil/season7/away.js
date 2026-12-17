// Evaluation only. Compile the sibling simulator in memory and run its
// HeadlessEnv, spawn code, full-skill BotBrain and action queues unchanged.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createAgent} from '../season4/agents.js'
import {loadNet} from '../versus/booster.js'
import {build,route} from './builds.js'
const require=createRequire(new URL('../diepcustom/package.json',import.meta.url))
const src=fileURLToPath(new URL('../../danny/booster/sim/src/',import.meta.url))
export function compileAway(){
  const {buildSync}=require('esbuild')
  const result=buildSync({stdin:{loader:'ts',resolveDir:src,contents:`
    export {HeadlessEnv,INFO_DIM} from './Headless/Env'
    export {captureFor,toInputs,External} from './Headless/External'
    export {DEFAULT_OPPONENT_TANKS} from './Headless/Tanks'
    export {AI} from './Entity/AI'
  `},format:'cjs',platform:'node',packages:'external',bundle:true,write:false})
  return result.outputFiles[0].text
}
export const classes=[14,2,42,5,18,29,39,21,22,28,49,25,23,24,51,50,38,12,26,52,17,48,34,35,33,32,40,43,54,55,10,20]
export const fastClasses=classes.filter(t=>![23,24,38,50,51].includes(t))
export function referee(source){
  const mod={exports:{}},math=Object.create(Math)
  new Function('module','exports','require','Math',source)(mod,mod.exports,require,math)
  const {HeadlessEnv,captureFor,toInputs,External,AI}=mod.exports
  let network
  const actions=new Int32Array(6)
  return ({policy,enemy,fast=false,seed,limit=2250,delay=2,mode='script',stride=0,inspect,settle=false,inspectStart})=>{
    let state=seed
    math.random=()=>{
      state=(state+0x6d2b79f5)|0
      let z=Math.imul(state^state>>>15,state|1)
      z^=z+Math.imul(z^z>>>7,z|61)
      return ((z^z>>>14)>>>0)/4294967296
    }
    AI._aiHashCounter=0
    if(!['final','reverse','script','reference'].includes(mode))throw Error('Unknown native evaluation mode')
    const reverse=mode==='reverse',latest=mode==='final'||reverse,reference=mode==='reference'
    if(latest||reference)network??=loadNet('runs/s7/final-boost')
    const player=policy?.build??{tank:14,stats:[7,7,7,7,5,0,0,0]}
    build(player.tank,player.stats)
    const stats=player.stats.toReversed().join('/')
    External.create=latest?()=>()=>({}):null
    const env=new HeadlessEnv({
      mode:'duel',num_games:1,slots_per_game:2,learner_slots:1,frame_skip:2,max_game_ticks:limit,
      agent_path:latest&&!reverse||reference?[8,9,23]:route(player.tank).slice(1),
      agent_build:latest&&!reverse||reference?network.meta.build:stats,
      agent_priority:['move','reload','damage','pen','body','maxhp','bspeed','regen'],
      mask_class_ids:[],class_dropout:0,p_scripted:1,bot_skill:[1,1],obs_noise:0,obs_drop:0,dr_scale:0,
      arena_size:[5000,8000],shapes:[50,130],spawn_dist:[600,2200],latency_ticks:[delay,delay],
      fast_build_frac:Number(fast),opponent_tanks:[enemy??14],
      external:latest?{module:'camera',tank:reverse?23:player.tank,build:reverse?network.meta.build:stats}:undefined
    })
    env.resetAll()
    const inst=env.games[0],game=inst.game,ourSeat=Number(latest&&!reverse),me=inst.slots[ourSeat]
    if(latest){
      const booster=inst.slots[1-ourSeat]
      const equipped=Array.from(booster.player.camera.cameraData.values.statLevels.values)
      if(booster.player.tank.currentTank!==23||equipped.reverse().join('/')!==network.meta.build)throw Error('Booster loadout mismatch')
      // Both slots have a native observation and policy action queue. In
      // the reverse diagnostic the second slot receives the PPO actor.
      if(reverse){
        booster.ext=null
        booster.controller=0
        booster.brain=null
      }
    }
    // Diagnostic only. In this version of HeadlessEnv the first automatic
    // drones can lose their team on the spawn tick. Compare with both
    // cameras past the transient needsDelete bit. Normal matches keep it.
    if(settle)for(const slot of inst.slots)slot.player.camera.entityState&=~4
    const side=Math.round(game.arena.arenaData.values.rightX-game.arena.arenaData.values.leftX)
    let alternateDropped=0
    if(!reference){
      const stats=Array.from(me.player.camera.cameraData.values.statLevels.values)
      if(me.player.tank.currentTank!==player.tank||stats.join()!==player.stats.join())throw Error('Away build mismatch '+stats)
      const act=createAgent(policy,side)
      // Use the same two-tick sampling and delay as the native bot.
      // HeadlessEnv's default external interface would skip the delay.
      me.ext=null
      me.controller=1
      me.brain={decide(){
        const view=captureFor(game,me.player,game.tick-inst.startTick)
        const action=act(view.frame)
        if(action?.alternate)alternateDropped++
        inspect?.(view.frame,action)
        return toInputs(view,action)
      }}
    }
    if(inspectStart)inspectStart(inst.slots.map(({player,controller,delay})=>{
      const {x,y}=player.tank.positionData.values
      return {x,y,tank:player.tank.currentTank,controller,delay}
    }))
    const trace=[]
    try{
      for(let i=0;i<=limit;i+=2){
        if(stride&&i%stride===0)trace.push(env.renderState(0))
        if(latest||reference){
          const offset=reverse?env.obs.length/2:0
          actions.set(network.act(env.obs.subarray(offset,offset+env.obs.length/2)),reverse?3:0)
        }
        env.step(actions)
        if(env.done[0]){
          const sign=ourSeat?-1:1
          return {seed,side,enemy,fast,mode,delay,settle,result:sign*env.info[0]||0,ticks:env.info[5],timeout:env.info[0]===0&&env.info[5]>=limit,
            ...(alternateDropped?{alternateDropped}:{}),...(stride?{trace}:{})}
        }
      }
      throw Error('HeadlessEnv failed to terminate')
    }finally{env.games[0].game.dispose();External.create=null}
  }
}
