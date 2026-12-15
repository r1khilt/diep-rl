import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {match} from '../polar/bench.js'
import {first,spec,schedule,load} from './run.js'
import {responseSpec,leagueSpec} from './response.js'
import {evaluation} from './assess.js'
import {study} from './factory.js'
import {prototypes} from './field.js'
export function record(name,i,id){
 const sets={first,screen:responseSpec(load('first')),league:leagueSpec(load('first'),load('screen')),
  ...evaluation().panels,factory:study}
 assert.ok(Object.hasOwn(sets,name))
 const args=sets[name],[players,bench]=args
 const packet=load(name)
 assert.deepEqual(packet.config,spec(...args))
 const jobs=schedule(packet.config)
 assert.ok(Number.isInteger(i)&&i>=0&&i<jobs.length)
 const q=jobs[i],j=q.ids.indexOf(id)
 assert.ok(j>=0)
 const expected=packet.records[i][j]
 assert.deepEqual(match({players,bench,limit:1500},q,id),expected)
 return {packet:digest(packet),i,j,id,actor:digest(players[id]),build:players[id].build,
  rival:digest(bench[q.enemy]),enemy:q.enemy,seed:q.seed,mode:q.condition,seat:q.seat,expected}
}
if(import.meta.main)console.log(record(process.argv[2],Number(process.argv[3]),process.argv[4]??'Armor'))
