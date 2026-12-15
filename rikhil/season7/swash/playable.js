// The rule selects either the existing two-tick expert or the original
// continuation, using the first eligible mirror encounter in each game.
export function install(pilot,model){
  if(pilot.arc)return {...pilot,pilot:install(pilot.pilot,model)}
  const base=pilot.ballast?.pilot,gate=base?.prismarc
  if(pilot.build?.tank!==42||pilot.build.stats.join()!=='0,7,7,7,5,4,3,0'||
     gate?.rules.half!=='Gyrehalf'||gate.rules.gaps!=='Keep'||!gate.experts.Gyrehalf||
     gate.swash||gate.fixed||!Array.isArray(model?.nets)||model.nets.length!==3||
     model.risk!==.12||model.margin!==.03)throw Error('Expected the Dual 5 mirror policy and a frozen Swash selector')
  const inner={...base,prismarc:{...gate,swash:model}}
  return {...pilot,ballast:{...pilot.ballast,pilot:inner}}
}
