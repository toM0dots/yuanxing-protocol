import assert from 'node:assert/strict';
let max=0;for(let n=0;n<5000;n++){const f=[(n*.61803)%1,(n*.41421)%1],v=Array.from({length:16},(_,i)=>Math.sin(n*3+i*7)>0?1:0),w=f.map(t=>[1-t,1,1,t]);let reference=0;for(let y=0;y<4;y++)for(let x=0;x<4;x++)reference+=v[y*4+x]*w[0][x]*w[1][y]/9;
 const a=f.map(t=>2-t),b=f.map(t=>1+t),t0=a.map(t=>1/t),t1=f.map((t,i)=>t/b[i]);let optimized=0;
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){const tx=x?t1[0]:t0[0],ty=y?t1[1]:t0[1],i=y*8+x*2,s=(v[i]*(1-tx)+v[i+1]*tx)*(1-ty)+(v[i+4]*(1-tx)+v[i+5]*tx)*ty;optimized+=s*(x?b[0]:a[0])*(y?b[1]:a[1])/9;}
 max=Math.max(max,Math.abs(reference-optimized));}assert(max<1e-12);console.log('PASS: 5,000 depth patterns; four bilinear shadow samples exactly match original 16-tap PCF weights. Maximum error:',max);
