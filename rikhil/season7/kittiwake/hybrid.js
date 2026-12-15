import {panel} from './confirm.js'
import {read,save} from '../../season6/common.js'
import {file,mutate,subset} from './game.js'
const model={...read(file('model')),narrow:true}
save(file('hybrid'),model)
const keys=['Triplet','Twin','PentaShot','MachineGun','Streamliner']
const arms={Rapid5:null,Kittiwake:model}
panel('hybrid-main',arms,2142200000,5,mutate(keys,2142210000,4),['burst','sampled'])
panel('hybrid-shift',arms,2142220000,2,mutate(keys,2142230000,2),['faster','slower','sparse','jitter','half'])
const neg=['AutoGunner','Overseer','Ranger','Factory','Skimmer','Hunter','Sprayer','GunnerTrapper','Overlord','TripleTwin','Booster','Fighter','AutoTrapper','Rocketeer','Tank','Hybrid']
panel('hybrid-off',arms,2142240000,2,subset(neg),['burst','sampled'])
