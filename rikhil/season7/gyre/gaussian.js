// Gyre's Gaussian sampler uses uniform 32-bit fractions. These reductions
// cover only its domains and keep intermediate roundings consistent across
// hosts. Adapted from V8 src/base/ieee754.cc (Node v26.5.0) and fdlibm.
//
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
// Developed at SunSoft, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.
//
// The original source code covered by the above license has been
// modified significantly by Google Inc.
// Copyright 2016 the V8 project authors. All rights reserved.

// Copyright 2014, the V8 project authors. All rights reserved.
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions are
// met:
//
//     * Redistributions of source code must retain the above copyright
//       notice, this list of conditions and the following disclaimer.
//     * Redistributions in binary form must reproduce the above
//       copyright notice, this list of conditions and the following
//       disclaimer in the documentation and/or other materials provided
//       with the distribution.
//     * Neither the name of Google Inc. nor the names of its
//       contributors may be used to endorse or promote products derived
//       from this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
// A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
// OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
// SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
// LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
// DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
// THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
// (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
// OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

const bits=new DataView(new ArrayBuffer(8))
function high(x){
  bits.setFloat64(0,x)
  return bits.getUint32(0)
}
function replace(x,word){
  bits.setFloat64(0,x)
  bits.setUint32(0,word)
  return bits.getFloat64(0)
}
// The original small pilot on arm64 used multiply-add with one rounding.
// Represent a nonzero normal as its signed significand times a power of
// two. Our limited domain keeps the aligned integer and exponent in range.
function split(x){
  const e=(high(x)>>>20)&0x7ff
  const m=(bits.getBigUint64(0)&0xfffffffffffffn)|0x10000000000000n
  return [x<0?-m:m,e-1075]
}
function fused(x,y,z){
  if(!x||!y||!z)return x*y+z
  const [a,i]=split(x),[b,j]=split(y),[c,k]=split(z)
  const e=Math.min(i+j,k)
  return Number(((a*b)<<BigInt(i+j-e))+(c<<BigInt(k-e)))*2**e
}
const separate=(x,y,z)=>x*y+z
const horner=(m,x,...a)=>a.reduceRight((r,t)=>m(r,x,t))

function log(x,m){
  if(!(x>=2**-32&&x<=1))throw new RangeError('Expected a positive uniform sample')
  const top=high(x),mantissa=top&0xfffff
  const scale=(mantissa+0x95f64)&0x100000
  const k=(top>>>20)-1023+(scale>>>20)
  const f=replace(x,mantissa|(scale^0x3ff00000))-1
  const hi=k*6.93147180369123816490e-1,lo=k*1.90821492927058770002e-10
  if(((2+mantissa)&0xfffff)<3){
    if(!f)return hi+lo
    const r=f*f*m(-f,1/3,.5)
    return k?hi-((r-lo)-f):f-r
  }
  const s=f/(2+f),z=s*s,w=z*z
  const even=w*horner(m,w,3.999999999940941908e-1,2.222219843214978396e-1,1.531383769920937332e-1)
  const odd=z*horner(m,w,6.666666666666735130e-1,2.857142874366239149e-1,
    1.818357216161805012e-1,1.479819860511658591e-1)
  const r=odd+even
  if(((mantissa-0x6147a)|(0x6b851-mantissa))>0){
    const half=.5*f*f
    return k?hi-((half-m(s,half+r,lo))-f):f-m(-s,half+r,half)
  }
  return k?hi-(m(s,f-r,-lo)-f):m(-s,f-r,f)
}

function cosine(x,y,m){
  const ix=high(Math.abs(x))
  if(ix<0x3e400000)return 1
  const z=x*x,r=z*horner(m,z,4.16666666666666019037e-2,-1.38888888888741095749e-3,
    2.48015872894767294178e-5,-2.75573143513906633035e-7,
    2.08757232129817482790e-9,-1.13596475577881948265e-11)
  const q=ix<0x3fd33333?0:ix>0x3fe90000?.28125:replace(0,ix-0x200000)
  return (1-q)-((.5*z-q)-m(z,r,-x*y))
}
function sine(x,y,m){
  if(high(Math.abs(x))<0x3e400000)return x
  const z=x*x,v=z*x,r=horner(m,z,8.33333333332248946124e-3,-1.98412698298579493134e-4,
    2.75573137070700676789e-6,-2.50507602534068634195e-8,1.58969099521155010221e-10)
  return x-m(v,1.66666666666666324348e-1,m(z,(.5*y-v*r),-y))
}
const multiples=[0,0x3ff921fb,0x400921fb,0x4012d97c,0x401921fb]
function cos(angle,m){
  if(!(angle>=0&&angle<=2*Math.PI))throw new RangeError('Expected one turn')
  const ix=high(angle)
  if(ix<=0x3fe921fb)return cosine(angle,0,m)
  const small=ix<0x4002d97c
  const n=small?1:Math.floor(angle*6.36619772367581382433e-1+.5)
  let r=angle-n*1.57079632673412561417,w=n*6.07710050650619224932e-11
  const lost=()=>(ix>>>20)-(high(Math.abs(r-w))>>>20)
  if(ix===multiples[n]&&(small||lost()>16)){
    const t=r
    w=n*6.07710050630396597660e-11
    r=t-w
    w=n*2.02226624879595063154e-21-(small?0:(t-r)-w)
    if(!small&&lost()>49){
      const a=r
      w=n*2.02226624871116645580e-21
      r=a-w
      w=n*8.47842766036889956997e-32-((a-r)-w)
    }
  }
  const x=r-w,y=(r-x)-w
  return n===1?-sine(x,y,m):n===2?-cosine(x,y,m):n===3?sine(x,y,m):cosine(x,y,m)
}
// Only the twelve archived pilot/smoke recipes used the fused convention.
export function gaussian(random,pilot=false){
  const m=pilot?fused:separate
  return Math.sqrt(-2*log(1-random(),m))*cos(2*Math.PI*random(),m)
}
