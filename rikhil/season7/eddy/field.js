import {read} from '../../season6/common.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
const factory=id=>read('season7/'+id+'/local.json')
const roster=read('season7/population/cycle1.json').roster.filter(q=>q.actor.build.tank===52)
const slot=id=>roster.find(q=>q.id===id+'-Quay').actor
export const targets={School:factory('school'),Kitehawk:factory('kitehawk'),League:slot('League')}
export const fresh={Champion:slot('Champion'),Class:slot('Class'),Generalist:slot('Generalist'),
 Osprey:factory('osprey'),Pincer:factory('pincer'),...rivals(['Factory'],2030880000,3,false,entireField)}
export const dev=['center','arena','half','burst','physics','jitter']
