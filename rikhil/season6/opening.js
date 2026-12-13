// All features are available at decision time from Trap's own view.
export function features(d,wall,speed,lateral,danger,hp,recent){
  const raw=[(d-420)/200,wall*2-1,speed/12,Math.abs(lateral)/8,danger/3,hp*2-1,recent]
    .map(x=>Math.max(-2,Math.min(2,x)))
  return [1,...raw,...raw.flatMap((v,i)=>raw.slice(i).map(w=>v*w))]
}
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
export const tactics=[
  {close:130,turn:.25,caution:.75,span:30},
  {close:65,turn:1.8,caution:1,span:45},
  {close:45,turn:-1.8,caution:1.2,span:45}
]
