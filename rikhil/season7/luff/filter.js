// Compare the tree and recurrent options with and without a camera gate.
// Evaluate complete games because a gate can also withdraw mid-intervention.
import {read} from '../../season6/common.js'
import {dataset,deployed} from './evaluate.js'
import {Variable} from '../sirocco/extension.js'
import {rivals} from '../gust/recipe.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {entireField} from '../sextant/panel.js'
import {allocation,player} from '../ballast/recipe.js'

const pilot=dataset('dev','pilot')
export const Careful=deployed(pilot,'Careful')
export const Paired=deployed(pilot,'Paired')
export const shield=(p,base=Variable)=>({...base,luff:{...p.luff,guard:'rapid'}})
export const Gated=shield(Careful),Guarded=shield(Paired)
const Speed5=player(allocation(5),{},Variable)
const Gate5=shield(Careful,Speed5),Guard5=shield(Paired,Speed5)
const sheet=(seed,n,bench,players,conditions=Object.keys(modes))=>({seed,n,bench,players,conditions,limit:1500})
const suite={Variable,Careful,Gated,Guarded,Inside:shield({luff:{warm:384,constant:3}})}
const {SpreadShot,Factory,...others}=entireField
const Haven2=read('models/haven2.json'),School=read('season7/school/local.json')
const field={...others,Haven2,School}
const names=['PentaShot','Twin','Triplet','FlankGuard','TripleTwin','MachineGun','Annihilator']
export const panels={
  shield:sheet(1955000000,3,{...rivals(names,1958300000,1),Haven2},suite,
    ['center','open','half','physics','burst','loss']),
  steady:sheet(1955100000,6,rivals(names,1958310000,4),suite),
  general:sheet(1955200000,4,field,{Variable,Gated,Guarded,Speed5,Gate5,Guard5}),
  repeat:sheet(1955300000,9,rivals(['PentaShot','Twin','Triplet','TripleTwin','MachineGun'],1958320000,5),
    {Speed5,Gate5,Guard5})
}
if(import.meta.main)await experiment('luff',panels)
