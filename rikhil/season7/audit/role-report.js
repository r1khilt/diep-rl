import {read,save,count} from '../../season6/common.js'
import {isDeepStrictEqual} from 'node:util'

const roster={Dance:read('models/dance.json'),VTrace:read('season7/vtrace/local.json'),
  Cross:read('season7/vtrace/cross.json'),Echo:read('models/echo.json')}
export const recipe={roster,seed:75000000,per:0,versus:200,delay:2,bothSeats:true}
export function report(input){
  const {seed,per,versus,delay,bothSeats,settle,usage,rows}=input
  if(!isDeepStrictEqual({seed,per,versus,delay,bothSeats},{seed:75000000,per:0,versus:200,delay:2,bothSeats:true})||
    settle||rows.length!==Object.keys(roster).length*versus*2||usage.jobs!==rows.length)
    throw Error('Wrong two-seat schedule')
  const results={}
  for(const player of Object.keys(roster)){
    const record=mode=>{
      const games=rows.filter(g=>g.id===player&&g.mode===mode)
      if(games.length!==versus||games.some((g,i)=>g.seed!==seed+150000+i||g.settle||g.delay!==delay||
        ![-1,0,1].includes(g.result)))throw Error('Missing or invalid paired starts')
      return count(games)
    }
    results[player]={first:record('reverse'),second:record('final')}
  }
  return {start:seed+150000,versus,delay,results}
}
if(import.meta.main){
  if(process.argv[2]==='prepare')save('runs/s7/role-in.json',recipe)
  else{
    const config=read('runs/s7/role-in.json')
    if(!isDeepStrictEqual(config.roster,roster))throw Error('Player checkpoint changed')
    save('dashboard/s7-roles.json',report(read('runs/s7/role.json')))
  }
}
