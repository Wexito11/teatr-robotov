const $=i=>document.getElementById(i),TAU=Math.PI*2,D2R=Math.PI/180;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,ss=(x,a=0,b=1)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

