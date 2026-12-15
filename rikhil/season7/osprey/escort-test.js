import {read} from '../../season6/common.js'
import {select} from './select.js'
import {survey} from './run.js'
import {make} from './first.js'

export function groupTest(record){
 const head=record.selected
 const players={Early:survey.Early,Evolved:head}
 const add=(id,escort,base=head)=>players[id]=make({...base.osprey,escort},base.build.stats.join(''))
 for(const d of [1,2,3,4])add('Phase'+d,{delay:d})
 add('Between',{keep:true,approach:60})
 add('Cordon',{flank:275,depth:210,dodge:2,coast:11})
 add('Cluster',{flank:85,depth:225,separate:5,coast:8})
 add('Offset',{flank:180,depth:100,approach:120,coast:12,separate:50,dodge:2})
 add('Far',{flank:310,depth:30,dodge:.15,separate:75,fire:13})
 add('Late',{start:72,flank:140,depth:220,match:.2,fire:13,dodge:1.5})
 add('Stock',{keep:true,match:.2},make())
 return players
}
if(import.meta.main)await select('escort',groupTest(read('runs/s7/osprey-select.json')),1640500000,7)
