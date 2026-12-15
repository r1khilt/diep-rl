import {read} from '../../season6/common.js'
export function setup(source='-'){
  const extra=source==='-'?{}:read(source)
  const sieve=read('models/sieve.json'),lake=read('models/lake.json')
  const bolt={...sieve,striker:{...sieve.striker,breaker:{}}}
  const attack={lead:.41,extra:1,stack:.88,gap:80,avoid:2,margin:17,orbit:.52,turn:20}
  const sparrow={build:sieve.build,striker:{gap:530,orbit:.9,margin:27,avoid:5,lead:.7,extra:-1,center:-.3}}
  const roster={Prism:read('models/prism.json'),Sparrow:sparrow,Sieve:sieve,Lake:lake,...extra.bench,...extra.players}
  const bench=Object.fromEntries(Object.entries(roster).filter(([,w])=>w?.build?.tank===42))
  const base=extra.base??bolt
  return {bench,policy:{build:base.build,student:{core:base.striker,attack:extra.attack??attack,stride:extra.stride??80}}}
}
