import Flock from '../flock/local.json' with {type:'json'}
import {read} from '../../season6/common.js'
import {opponents} from '../league.js'
export const loadLeague=()=>{
  const get=n=>read('models/'+n+'.json')
  const Sieve=get('sieve'),Lake=get('lake')
  const breaker=w=>({...w,striker:{...w.striker,breaker:{}}})
  return {...opponents,Sieve,Lake,Bolt:breaker(Sieve),Breach:breaker(Lake),Prism:get('prism'),
    Orbit:get('orbit'),Talon:get('talon'),Snow:get('snow'),Pioneer:get('pioneer'),
    Flock}
}
