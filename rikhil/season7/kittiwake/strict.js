import {panel} from './confirm.js'
import {read,save} from '../../season6/common.js'
import {file,mutate,subset} from './game.js'
const model={...read(file('hybrid')),strict:true}
save(file('strict'),model)
const keys=['Triplet','Twin','PentaShot','MachineGun','Streamliner']
const arms={Rapid5:null,Kittiwake:model}
panel('strict-main',arms,2142300000,5,mutate(keys,2142310000,4),['burst','sampled'])
panel('strict-shift',arms,2142320000,2,mutate(keys,2142330000,2),['faster','slower','sparse','jitter','half'])
const neg=['AutoGunner','Overseer','Ranger','Factory','Skimmer','Hunter','Sprayer','GunnerTrapper','Overlord','TripleTwin','Booster','Fighter','AutoTrapper','Rocketeer','Tank','Hybrid']
panel('strict-off',arms,2142340000,2,subset(neg),['burst','sampled'])
