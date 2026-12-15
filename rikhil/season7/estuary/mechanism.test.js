import assert from 'node:assert/strict'
import test from 'node:test'
import {bench,players,study} from './factory.js'
import {initial,prototypes} from './field.js'
import {schedule,spec} from './run.js'
import {digest} from '../matched.js'
test('Armor and its two ablations differ only at the assigned layer',()=>{
 const {trim,...rest}=players.Armor
 assert.equal(digest(trim),digest(initial.Stout.trim))
 assert.deepEqual(rest,players.Lead)
 assert.deepEqual({...rest,ballast:{...rest.ballast,lead:0}},players.Plain)
 assert.equal(players.Armor,prototypes.Armor)
 assert.equal(players.Armor.build.stats[4],3)
})
test('mechanism panel has six Factory rivals and 3024 scheduled games',()=>{
 assert.ok(Object.values(bench).every(w=>w.build.tank===52))
 const jobs=schedule(spec(...study))
 assert.equal(jobs.length,504)
 assert.equal(jobs.reduce((n,q)=>n+q.ids.length,0),3024)
 for(let i=0;i<jobs.length;i+=2)assert.deepEqual({...jobs[i],seat:1},jobs[i+1])
})
import {load} from './run.js'
test('the recorded Factory ablations agree in every terminal field',()=>{
 const packet=load('factory'),report=load('factory-report')
 assert.equal(digest(packet),report.hash)
 const ids=Object.keys(packet.config.players)
 for(const row of packet.records)for(const k of ['Plain','Lead'])
  assert.deepEqual(row[ids.indexOf(k)],row[ids.indexOf('Armor')])
})
