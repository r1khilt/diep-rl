import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {roster} from './fixture.js'

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const load=name=>read('runs/s7/throughput-'+name+'.json')
const silent=load('silent'),indexed=load('indexed'),verify=load('verify')
assert.deepEqual(silent.pairs.map(q=>[q.seed,q.ticks]),indexed.pairs.map(q=>[q.seed,q.ticks]))
assert.equal(verify.rows.length,verify.n)
assert.equal(verify.rows.reduce((s,q)=>s+q.ticks,0),verify.ticks)
const hashes=Object.fromEntries(Object.entries(roster).map(([k,w])=>[k,digest(w)]))
save('season7/throughput/results.json',{hashes,silent,indexed,verify})
