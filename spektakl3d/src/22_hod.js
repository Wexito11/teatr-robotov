/* ---------- движок сцен: общий для обеих сказок ---------- */
const say=x=>1+x.length*.075;
// кулисы: по одной прямой шторе с каждой стороны. WX — внутренний край, WY — на какой глубине висит.
// За шторой и в проходе роботы прижимают руки, поэтому могут стоять теснее
// Когда будут размеры зала, достаточно поменять WX: места за шторами и проходы сдвинутся вместе с ней
const WX=3.6,WY=4.4,KX=WX-2.9,wing=(x,y)=>Math.abs(x)>2+KX&&y>WY;
const angd=(a,b)=>((b-a+540)%360+360)%360-180;
// места за шторой (s: −1 слева, 1 справа; k: 0 у прохода, 1 дальше, 2 в глубине), проход и место, откуда выглядывают
const SL=(s,k)=>[[s*(3.83+KX),5.1],[s*(5.26+KX),5.1],[s*(4.55+KX),6.33]][k],gate=s=>[s*(2.3+KX),4.95],pk=s=>[s*(3+KX),5.02];
const outw=(s,k)=>[...(k===2?[[s*(3.4+KX),5.75]]:k===1?[[s*(3.9+KX),5.1]]:[]),gate(s)],inw=(s,k)=>[gate(s),...(k===2?[[s*(3.4+KX),5.75]]:k===1?[[s*(3.9+KX),5.1]]:[]),SL(s,k)],OR=[0,2,1];
const peek=s=>s<0?'peek_left':'peek_right',hush_={face:-90,v:.9,mv:'sneak'};
// who — роли на сцене; ID — что делает роль, когда стоит; WK — как ходит; V — скорость, м/с
function hod(who,ID,WK,V){
 const SCN=[],START={},PATH={},cur={},put0=(r,p,h=-90)=>{START[r]=[...p,h];cur[r]=[...p,h];PATH[r]=[]};
 // одна сцена: f получает команды go (идти по точкам), turn (повернуться), act (движение), ln (реплика)
 const scene=(o,f)=>{const m={},pa={};for(const r of who){m[r]=[[0,ID[r]]];pa[r]=[]}const l=[];
  const act=(r,t,c)=>{const q=m[r];while(q.length&&q[q.length-1][0]>=t-.05)q.pop();q.push([+t.toFixed(2),c])};
  const turn=(r,t,h,v=200)=>{const c=cur[r],e=t+Math.max(.25,Math.abs(angd(c[2],h))/v);pa[r].push([t,...c],[e,c[0],c[1],h]);c[2]=h;return e};
  const go=(r,t0,pts,{v=V[r],end=-90,face,mv=WK[r],then=ID[r],a=1.8}={})=>{const c=cur[r],K=pa[r],P=[[c[0],c[1]],...pts],S=[[...P[0],0]];
   for(let i=0;i<P.length-1;i++){const A=P[Math.max(0,i-1)],B=P[i],C=P[i+1],D=P[Math.min(P.length-1,i+2)],k=Math.max(4,Math.ceil(Math.hypot(C[0]-B[0],C[1]-B[1])/.1));for(let j=1;j<=k;j++){const u=j/k,q=[0,1].map(z=>.5*(2*B[z]+(C[z]-A[z])*u+(2*A[z]-5*B[z]+4*C[z]-D[z])*u*u+(3*B[z]-A[z]-3*C[z]+D[z])*u**3)),p=S[S.length-1];S.push([...q,p[2]+Math.hypot(q[0]-p[0],q[1]-p[1])])}}
   const L=S[S.length-1][2],ta=Math.min(v/a,Math.sqrt(L/a)),T=L/(a*ta)+ta,N=Math.ceil(T/.12);let t=t0,h=c[2],i=0;K.push([t,...c]);act(r,t0,mv);
   const pos=s=>{while(i<S.length-2&&S[i+1][2]<s)i++;const p=S[i],q=S[i+1],u=cl((s-p[2])/(q[2]-p[2]||1));return[mix(p[0],q[0],u),mix(p[1],q[1],u),Math.atan2(q[1]-p[1],q[0]-p[0])/D2R]};
   const d0=face??pos(.05)[2];i=0;if(Math.abs(angd(h,d0))>60){t+=Math.abs(angd(h,d0))/280;h=d0;K.push([t,c[0],c[1],h])}
   for(let j=1;j<=N;j++){const x=T*j/N,s=x<ta?a*x*x/2:x>T-ta?L-a*(T-x)**2/2:a*ta*(x-ta/2),p=pos(s);h+=cl(angd(h,face??p[2]),-28,28);K.push([t+x,p[0],p[1],h,1])}
   t+=T;const p=pts[pts.length-1];cur[r]=[p[0],p[1],h];if(end!==null&&Math.abs(angd(h,end))>2)t=turn(r,t,end,260);if(then)act(r,t-.2,then);return t};
  const ln=(t,r,x)=>{l.push([+t.toFixed(1),r,x]);return t+say(x)};
  const s={b:.5,...o,m,l};f({go,turn,act,ln,m,pa,s});l.sort((a,b)=>a[0]-b[0]);SCN.push(s);for(const r of who){pa[r].sort((a,b)=>a[0]-b[0]);PATH[r].push(pa[r])}};
 return{SCN,START,PATH,cur,put0,scene}}
