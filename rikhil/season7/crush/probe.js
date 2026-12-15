// Fixed comparison of steering, turret interception and timing variants.
import {read,save} from '../../season6/common.js'
import {Dance,crush} from './league.js'
const [name='crush-grid',fit]=process.argv.slice(2)
if(!/^crush[\w-]*$/.test(name))throw Error('Expected crushNAME')
const grid={
  plain:{},focus:{guard:350},wide:{guard:640,front:-.6},
  wipe:{guard:600,front:-1,gap:480,chase:.1,avoid:.5,strafe:1},
  rush:{guard:0,strafe:.01,avoid:.01,gap:0,lead:.55},
  sweep:{guard:320,front:0,avoid:.04,strafe:.02,gap:30},
  high:{lead:1,extra:1,guard:0},close:{lead:.32,extra:3,guard:0,avoid:.2},
  quick:{lead:.8,extra:0,avoid:.15,chase:0},safe:{guard:0,avoid:1,strafe:1},
  wings:{offhand:0}
}
const players={Dance}
if(fit==='clock'){
  players.Base=crush({sync:.45,search:true,lag:{}})
  players.Half=crush({sync:.45,search:true,lag:{phase:.5}})
}else if(!fit){
  for(const [id,params] of Object.entries(grid))players[id]=crush(params)
}else{
  const data=read(fit)
  players.Plain=crush()
  players.Trained=data.elite[0]
  players.Earlier=data.archive[1]
  players.Sync=crush({sync:.45})
  players.Late=crush({sync:.5,offset:4})
  players.Search=crush({search:true})
  players.Timing=crush({search:true,sync:.45})
  players.Tuned=crush({...data.elite[0].crush,search:true})
}
save('runs/s7/'+name+'.json',{players})
