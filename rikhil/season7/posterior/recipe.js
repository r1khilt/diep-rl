import {read,save} from '../../season6/common.js'
import {recipe} from '../intercept/config.js'
import {opponents} from '../league.js'
const local=k=>read('season7/'+k+'.json')
export function design(shard){
  const {held}=recipe()
  const Orbitals=local('orbitals/local'),Intercept=local('intercept/local')
  const bench={...held,Intercept,Orbitals,Response:local('response/local'),SafeStill:local('breakwater/safe-still'),
    Surge:local('duelist/surge'),Stone:local('undertow/stone'),Shift:local('undertow/shift'),
    Breakwater:local('breakwater/local'),Flank:local('flank/local'),
    Factory:opponents.Factory,Overlord:opponents.Overlord,Spread:opponents.Spread}
  const smoke=shard===0
  return {version:1,shard,seed:smoke?1410900000:1411000000+10000*(shard-1),
    modes:smoke?['standard']:['standard','physics','arena','open','lag'],
    n:smoke?1:8,limit:smoke?240:1500,bench,held:Object.keys(bench).slice(8),
    medium:local('posterior/medium')}
}
if(import.meta.main){
  for(const shard of process.argv[2]==='smoke'?[0]:[1,2,3,4,5,6])
    save('runs/s7/posterior-'+shard+'-in.json',design(shard))
}
