import {read} from '../../season6/common.js'
import {entireField} from '../sextant/panel.js'
import {rivals} from '../orrery/recipe.js'
export const names=['haven2','equinox','kestrel']
export const pilots=names.map(k=>read('models/'+k+'.json'))
const keys=['AutoGunner','Sprayer','Hunter','Predator','Overlord','Rocketeer','Skimmer','Annihilator']
const get=k=>read('season7/'+k+'/local.json')
export const train={...Object.fromEntries(keys.map(k=>[k,entireField[k]])),School:get('school'),Mirror:entireField.SpreadShot}
export const fresh={...rivals(keys,2040800000,1,false,entireField),Kitehawk:get('kitehawk'),MirrorNew:read('models/solstice.json')}
export const controls=Object.fromEntries(Object.entries(entireField).filter(([k])=>!keys.includes(k)&&!['Factory','SpreadShot'].includes(k)))
export const core=['center','physics','half','sampled','burst','clean']
export const hold=['arena','open','short','jitter','near','far','loss','uneven']
