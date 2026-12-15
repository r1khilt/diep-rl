// Evaluation-only copy of the actual arena factory, with the listener,
// log sink, GUI and wall clock excluded. No network endpoint is opened.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {capture,packets,duelStats} from '../../sim/episode.js'
import {rng} from '../../sim/engine.js'
import {createAgent} from '../../season4/agents.js'
import {dannyExports,dannyPlugin} from '../../versus/headless.js'

const server=readFileSync(new URL('../../arena/server.js',import.meta.url),'utf8')
function between(left,right){
  assert.equal(server.split(left).length,2,'Arena source changed at '+left)
  const tail=server.slice(server.indexOf(left))
  assert.ok(tail.indexOf(right)>0,'Arena source changed at '+right)
  return tail.slice(0,tail.indexOf(right))
}
const src=fileURLToPath(new URL('../../diepcustom/src/',import.meta.url))
const localRequire=createRequire(src+'Client.ts')
const compile=between('const localRequire =','const upstream =')
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
const bundle=await new AsyncFunction('src','createRequire','dannyPlugin','dannyExports',
  compile+'\nreturn output.outputFiles[0].text')(src,createRequire,dannyPlugin,dannyExports)
const boot=new Function('module','exports','require','Math','setInterval','setTimeout','console',bundle)
const roomCode=between('const alive =','const arenas =')
assert.equal(roomCode.split('    key, label,').length,2)
const factory=source=>new Function('e','Math','capture','packets','duelStats','createAgent','appendFileSync','console',
  'const SIDE=3000,PENTA=14,log=null;\n'+source.replace('    key, label,',
    '    key, label,inspect:()=>({human,bot,round,game,restart,record}),')+'\nreturn arena')

const open=factory(roomCode)
function placement(seed){
  // The arena map picks two provisional positions and one final pair.
  // Match the physical final pair to episode.js's arena distribution.
  const r=rng(seed^0xdeadbeef)
  r();r()
  const queue=[.35,.62,r(),r(),.58,.32,r()]
  return Object.assign(Object.create(Math),{random:()=>queue.length?queue.shift():r()})
}
export function room(seed,weights,makeActor=createAgent){
  assert.ok(!weights.booster&&weights.build,'Requires an explicit camera build')
  const api={exports:{}},timers=[],observations=[],logs=[]
  const math=Object.assign(Object.create(Math),{random:rng(seed)})
  const logger={log(){},warn(){},error(...args){throw Error(args.map(String).join(' '))}}
  boot(api,api.exports,localRequire,math,(fn,ms)=>{timers.push({fn,ms});return timers.length},
    ()=>{throw Error('Unexpected timer')},logger)
  const e=api.exports
  const observe=(w,side)=>{
    const actor=makeActor(w,side)
    return frame=>{
      const input=actor(frame)
      observations.push({frame,input})
      return input
    }
  }
  const place=open(e,placement(seed),capture,packets,duelStats,observe,
    (_,line)=>logs.push(JSON.parse(line)),logger)
  const instance=place('parity','Parity',weights)
  const human=instance.join({send(){},getUserData:()=>({ipAddress:'local'})})
  human.accessLevel=e.AccessLevel.PublicAccess
  human.acceptClient()
  human.onMessage(Uint8Array.of(e.ServerBound.Spawn,0).buffer,true)
  assert.equal(timers.length,1)
  const advance=()=>timers[0].fn()
  advance()
  const {bot,game}=instance.inspect()
  function step(input=null){
    if(input!==null){
      const frame=capture(human,game.tick,e)
      for(const bytes of packets(e,input,frame))human.onMessage(bytes.buffer,true)
    }
    advance()
  }
  return {e,game,clients:[human,bot],inspect:instance.inspect,step,observations,logs,ms:timers[0].ms}
}

export function snapshot(client){
  const c=client.camera.cameraData.values,t=c.player
  if(!t)return null
  return {x:t.positionData.values.x,y:t.positionData.values.y,cx:c.cameraX,cy:c.cameraY,
    flags:client.inputs.flags,mouse:[client.inputs.mouse.x,client.inputs.mouse.y],
    size:t.physicsData.values.size,hp:t.healthData.values.health,max:t.healthData.values.maxHealth,
    level:c.level,zoom:c.FOV,stats:Array.from(c.statLevels.values),tickSpawn:c.spawnTick}
}
