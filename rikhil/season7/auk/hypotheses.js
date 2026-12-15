import {targets,run} from './games.js'
export const difficult=['sampled','burst','far','physics','clean']
const g=(predict={},other={})=>({keep:true,predict,...other})
export const dodge={drive:0,orbit:0,dodge:13,trust:2,stick:.3,margin:28,wall:0,edge:0,residual:.01,recover:false}
export const players={
 Haven2:null,Memory:g(),Momentum:g({learn:0,carry:1}),Coast:g({learn:0,carry:0}),
 Immediate:g({lead:.15,learn:0}),Pattern:g({learn:1,carry:.25,lead:.89}),
 Fan:g({wings:4,shift:0,extra:.5}),Brake:g({lead:.5,wings:3,carry:.32,learn:.5,curve:2}),
 Adaptive:g({lead:.94,wings:4,extra:1.5,learn:.88,curve:4,mix:.95,dist:215}),
 Soft:g({lead:.83,mix:.38,dist:155,learn:.67,carry:.8,swap:14}),Left:g({shift:-1}),Right:g({shift:1}),
 Dodge:dodge,Late:{...dodge,second:3,margin:45,horizon:32,prior:1},Both:{...dodge,predict:{}},
 Lateral:{...dodge,side:4,residual:0},Anchor:{...dodge,drive:2,gap:500,side:1,residual:0},
 Blind:{aimOnly:true,recover:true,memory:1,life:130}
}
if(import.meta.main)run('hypotheses',players,targets,1940200000,difficult,5,1500)
