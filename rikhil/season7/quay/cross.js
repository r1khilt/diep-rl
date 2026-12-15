// Aim from the flanks. Distribute units over two points expressed in
// relation to the moving rival, nudging them away from the main firing
// line. Keep the measured volley control for release ticks.
export function flank(q,a,p,nx,ny,d,t){
  const relative=(q.y-a.y)*nx-(q.x-a.x)*ny
  const half=Math.abs(relative)>p.split?Math.sign(relative):q.sign
  const depth=p.depth+p.pulse*Math.sin(t*.13)
  const lateral=p.flank*half
  const reach=Math.max(-100,Math.min(depth,d-80))
  return [a.x+nx*(-reach)-ny*lateral,a.y+ny*(-reach)+nx*lateral]
}
