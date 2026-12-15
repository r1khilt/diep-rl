const defaults={end:126,release:36,back:-1,turn:0,keep:0,push:1.6,sweep:0,trust:.55,
  lead:28,inward:0,mask:0,reverse:false,stop:180,memory:25,trigger:9}
export const openings=[null,...[
 {},{release:65,turn:1},{release:55,turn:-1},{release:20,turn:1.7,back:.2},
 {release:32,turn:-1.7,back:.2},{release:0},{release:0,mask:25},{release:0,mask:26,reverse:true},
 {release:0,mask:52,reverse:true},{release:0,sweep:.75},{release:0,sweep:-.75},
 {release:0,inward:1.1,lead:55},{release:80,back:-1,turn:.25,trigger:2,trust:1},
 {end:48,release:48,back:-1,turn:0},{end:38,release:0,mask:38,trust:1,push:0}
].map(q=>({...defaults,...q}))]
