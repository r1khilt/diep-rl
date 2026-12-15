// Evaluate legal stat allocations with exactly the same controller.
import {experiment} from '../polar/experiment.js'
import {read} from '../../season6/common.js'
import {build} from '../builds.js'
import {allocation,player,sweep} from './recipe.js'
import {Variable} from '../sirocco/extension.js'
import {entireField} from '../sextant/panel.js'
import {opening} from '../wild/field.js'
import {modes} from '../polar/bench.js'
import {make} from './cross.js'
import {rivals} from '../gust/recipe.js'
const {Windrose,Plain0,Plain3,Plain6}=sweep
const {Triplet,Auto5,Factory,Rocketeer,PentaShot}=entireField
const Kitehawk=read('season7/kitehawk/local.json')
const {SpreadShot,...field}=entireField
const next=Object.fromEntries(Object.entries(field).map(([k,w])=>[k,opening(w.build.tank,2)]))
const bench={Windrose,Plain0,Plain3,Plain6,Triplet,Factory,Kitehawk,Auto5,PentaShot,
  Octo:next.OctoTank,Rocketeer,AutoGunner:next.AutoGunner}
export const variable=(s,m=0,r=0)=>player(allocation(s,m,r),{},Variable)
const players={Variable,Speed6:variable(6),Speed5:variable(5),Speed4:variable(4),
  Move1:variable(5,1),Move2:variable(5,2),Move3:variable(4,3),Heal:variable(5,0,1),
  Hull:player(build(42,[0,7,7,7,6,0,6,0]),{},Variable),Body:player(build(42,[0,7,7,7,6,6,0,0]),{},Variable)}
const hybrid={Variable,Speed6:players.Speed6,Speed5:players.Speed5,Speed4:players.Speed4,
  Trim6:make('trim',6,Variable),Trim5:make('trim',5,Variable),Trim4:make('trim',4,Variable)}
const trial=(seed,n,players,conditions,limit=1500)=>({seed,bench,n,players,conditions,limit})
const {Speed5,Move1,Heal}=players
const challenge={Haven2:read('models/haven2.json'),School:read('season7/school/local.json'),
  Plain1:sweep.Plain1,Plain2:sweep.Plain2,Plain5:sweep.Plain5,
  ...rivals(['Triplet','Twin','MachineGun','PentaShot','Auto5','OctoTank','AutoGunner',
    'Hunter','Rocketeer','GunnerTrapper','Annihilator'],1788310000,1)}
export const panels={
  rematchelite:{...trial(1787800000,4,{Variable,Speed5,Move1,Heal},['center','open','physics','half','burst','uneven']),bench:challenge},
  scoutelite:trial(1787300000,3,players,['center','open','half','jitter','burst'],1350),
  crossoverelite:trial(1787400000,8,hybrid,Object.keys(modes))
}
if(import.meta.main)await experiment('ballast',panels)
