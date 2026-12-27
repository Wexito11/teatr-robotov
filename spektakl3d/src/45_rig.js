/* ---------- настоящие модели: сетки и суставы из официальных URDF ---------- */
const RM={};
const axis=(m,a,t)=>{const k=a.findIndex(x=>Math.abs(x)>.9999);if(k>=0)return[RX,RY,RZ][k](m,t*a[k]);const c=Math.cos(t),s=Math.sin(t),d=1-c,[x,y,z]=a;return mul(m,[c+x*x*d,y*x*d+z*s,z*x*d-y*s,0,x*y*d-z*s,c+y*y*d,z*y*d+x*s,0,x*z*d+y*s,y*z*d-x*s,c+z*z*d,0,0,0,0,1])};
const vec=(m,[x,y,z])=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
function fk(R,q,root,ank){const G=[];for(const l of R.links){if(l.p===undefined){G.push(root);continue}
  const b=mul(G[l.p],l.m);if(ank&&!q['_'+l.c]&&/^a[pr][LR]$/.test(l.c)&&q[l.c]===undefined){const X=l.c[2],ux=b[1],uy=b[5],uz=b[9];const pf=l.c[1]==='p',P1=pf?Math.atan2(uz,uy):Math.asin(cl(uz,-1,1)),R1=pf?-Math.asin(cl(ux,-1,1)):Math.atan2(-ux,uy);for(const[c,v]of[['ap'+X,P1],['ar'+X,R1]]){const k=R.links[R.ix[c]];q[c]=cl(v,k.lo,k.hi)}}
  G.push(axis(b,l.a,q[l.c]||0))}return G}
async function loadModels(){
 const s=atob($('rm').textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);$('rm').remove();
 const buf=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
 const n=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n;
 for(const k in H){const R=RM[k]=H[k],I16=new Int16Array(buf,o+R.vo,R.nv*6),U8=new Uint8Array(buf,o+R.vo,R.nv*12),S8=new Int8Array(buf,o+R.vo,R.nv*12),ix=Uint32Array.from(new Uint16Array(buf,o+R.io,R.ni));
  R.id=k;R.P=new Float32Array(R.nv*3);R.C=new Uint8Array(R.nv);R.I=ix;R.ix={};
  const vb=new ArrayBuffer(R.nv*20),a=new Int16Array(vb),b=new Int8Array(vb),c=new Uint8Array(vb);
  for(let i=0;i<R.nv;i++){for(let j=0;j<3;j++){a[i*10+j]=I16[i*6+j];R.P[i*3+j]=I16[i*6+j]/32767*R.q;b[i*20+8+j]=S8[i*12+8+j]}const p=R.pal[R.C[i]=U8[i*12+6]];for(let j=0;j<3;j++)c[i*20+12+j]=p[1+j]*255;c[i*20+16]=p[4]*255;c[i*20+17]=p[5]*255;c[i*20+18]=U8[i*12+7]}
  R.links.forEach((l,i)=>{if(l.c)R.ix[l.c]=i;for(let j=l.i;j<l.i+l.ni;j++)ix[j]+=l.v});
  if(gl){R.a=gl.createVertexArray();gl.bindVertexArray(R.a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vb,gl.STATIC_DRAW);
   [[3,gl.SHORT,0],[3,gl.BYTE,8],[4,gl.UNSIGNED_BYTE,12],[4,gl.UNSIGNED_BYTE,16]].forEach(([z,ty,of],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,z,ty,true,20,of)});
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);R.links.forEach(l=>l.g={a:R.a,n:l.ni,t:gl.UNSIGNED_INT,o:l.i*4})}
  k==='go2'?prepDog(R):prepMan(R)}
}
// точки поверхности звена (для костюмов): вершины + доли треугольников
function points(R,li,f){const l=R.links[li],o=[],I=R.I,P=R.P,g=i=>[P[i*3],P[i*3+1],P[i*3+2]];for(let j=l.i;j<l.i+l.ni;j+=3){const a=g(I[j]),b=g(I[j+1]),c=g(I[j+2]);if(f&&!f(R.pal[R.C[I[j]]][0],(a[1]+b[1]+c[1])/3))continue;const m=Math.max(Math.hypot(...sub(a,b)),Math.hypot(...sub(b,c)),Math.hypot(...sub(a,c))),k=Math.min(12,Math.ceil(m/.014));for(let u=0;u<=k;u++)for(let v=0;v<=k-u;v++){const x=u/k,y=v/k,z=1-x-y;o.push([a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z])}}return o}
const bbox=p=>{const a=[9,9,9],b=[-9,-9,-9];for(const q of p)for(let j=0;j<3;j++){a[j]=Math.min(a[j],q[j]);b[j]=Math.max(b[j],q[j])}return{a,b,w:b[0]-a[0],h:b[1]-a[1],d:b[2]-a[2],c:a.map((x,j)=>(x+b[j])/2)}};
const HEADY={bumi:.21};
function prepMan(R){
 const Z=fk(R,{},I()),pz=c=>Z[R.ix[c]].slice(12,15),k0=pz('hpL'),k1=pz('knL'),fa=R.ix.apL<R.ix.arL?'apL':'arL',k2=pz(fa),v1=sub(k1,k0),v2=sub(k2,k1);
 R.th=Math.hypot(v1[1],v1[2]);R.sh=Math.hypot(v2[1],v2[2]);R.at=Math.atan2(v1[2],-v1[1]);R.as=Math.atan2(v2[2],-v2[1]);R.leg=R.th+R.sh;
 R.ft=['L','R'].map(X=>{const i=R.ix[R.ix.apL<R.ix.arL?'ar'+X:'ap'+X],b=bbox(points(R,i)),y=b.a[1],m=.12,p=[];for(const x of[m,1-m])for(const z of[m,1-m])p.push([mix(b.a[0],b.b[0],x),y,mix(b.a[2],b.b[2],z)]);const c=vec(Z[i],[b.c[0],y,b.c[2]]);return{i,p,x:c[0]+(X==='L'?1:-1)*.03*R.leg,z:c[2]}});
 R.hw=Math.max(...['hpL','hrL','hyL'].filter(c=>R.ix[c]!==undefined).map(c=>{const q=points(R,R.ix[c]);return q.length?Math.max(...q.map(v=>vec(Z[R.ix[c]],v)[0])):0}));
 R.eg=/^(g1|h2|r1)$/.test(R.id);
 const count={};R.links.forEach((l,i)=>{let n=0;for(let j=l.v;j<l.v+l.nv;j++)if(/head/i.test(R.pal[R.C[j]][0]))n++;count[i]=n});let hi=+Object.keys(count).sort((a,b)=>count[b]-count[a])[0],hf=n=>/head/i.test(n);
 R.ti=R.links[R.ix.spL].p;if(HEADY[R.id]){hi=R.ti;hf=(n,y)=>y>HEADY[R.id]}
 R.hd={i:hi,...bbox(points(R,hi,hf))};R.hf=hf;
}
function prepDog(R){const b=bbox(points(R,0));R.bb=b}

/* шаги: фаза считается по пройденному пути, поэтому стопы не скользят */
const GAIT={};
function gaitOf(k,leg){const key=k+leg.toFixed(2);if(GAIT[key])return GAIT[key];const h=.05,n=Math.ceil(END/h)+2,F=new Float32Array(n);let a=at(k,0);for(let i=1;i<n;i++){const b=at(k,Math.min(END,i*h)),d=Math.hypot(b[0]-a[0],b[1]-a[1])+Math.abs(((b[2]-a[2]+540)%360+360)%360-180)*D2R*.22;F[i]=F[i-1]+d/(leg*(.75+.75*cl(d/h/.9)));a=b}return GAIT[key]={F,h}}
function gait(k,t,leg){const{F,h}=gaitOf(k,leg),x=cl(t/h,0,F.length-1.01),i=x|0,f=mix(F[i],F[i+1],x-i),e=.06,A=at(k,Math.max(0,t-e)),Z=at(k,Math.min(END,t+e)),dt=Math.min(END,t+e)-Math.max(0,t-e),vx=(Z[0]-A[0])/dt,vy=(Z[1]-A[1])/dt,tr=Math.hypot(vx,vy),ro=Math.abs(((Z[2]-A[2]+540)%360+360)%360-180)*D2R/dt*.22,v=tr+ro,a=(at(k,t)[2])*D2R;
 // локальные оси: z — вперёд, x — влево
 const fz=tr>1e-4?(vx*Math.cos(a)+vy*Math.sin(a))/v:0,fx=tr>1e-4?(-vx*Math.sin(a)+vy*Math.cos(a))/v:0;return{f,w:ss(v,.02,.22),v,fz,fx,st:leg*(.75+.75*cl(v/.9))}}
const foot=(g,ph)=>{const D=.6,u=((g.f+ph)%1+1)%1,A=D*g.st;return u<D?[A*(.5-u/D),0]:[A*(-.5+ss((u-D)/(1-D))),Math.sin((u-D)/(1-D)*Math.PI)]};

function rigMan(id,p,g,m){if(p.mx)m=T(m,p.mx,0,0);
 const R=RM[BOT[id][1]],q={},cq=(c,v)=>{const i=R.ix[c];if(i===undefined)return 0;const l=R.links[i];return q[c]=cl(v,l.lo,l.hi)},S=R.leg/.83;
 let tw=p.tw,pit=p.pit;if(R.ix.hdy===undefined)tw+=p.hy*.45;if(R.ix.hdp===undefined)pit+=p.hx*.22;
 cq('hdy',p.hy);cq('hdp',p.hx);cq('wy',tw);const pr=pit-cq('wp',pit),rr=(p.rol-cq('wr',p.rol))*.7,sw=Math.asin(cl(p.sx*S/R.leg+p.rol*.25,-.24,.24)),of=[];
 for(const s of[1,-1]){const X=s>0?'L':'R',l=s>0?p.lL:p.lR,k=s>0?p.kL:p.kR,c=.24*Math.max(0,pit);let A=l+c,B=l-k+c,ph=s*(.03+p.spr)-sw;
  const[of0,li]=foot(g,s>0?0:.5);of.push([of0*g.fx*g.w,of0*g.fz*g.w]);
  if(g.w>.001){const z=of0*g.fz,y=R.leg*.955-li*.075*R.leg,d=Math.min(Math.hypot(z,y),R.leg*.998),A2=Math.atan2(z,y)+Math.acos(cl((R.th**2+d*d-R.sh**2)/(2*R.th*d),-1,1)),kn=Math.PI-Math.acos(cl((R.th**2+R.sh**2-d*d)/(2*R.th*R.sh),-1,1));A=mix(A,A2,g.w);B=mix(B,A2-kn,g.w);ph+=Math.atan2(of0*g.fx,R.leg)*g.w}
  const hp=cq('hp'+X,R.at-A-pr);cq('kn'+X,R.as-hp-pr-B);cq('hr'+X,ph-rr);
  const a=s>0?p.aL:p.aR,o=Math.max(s>0?p.oL:p.oR,.1),e=s>0?p.eL:p.eR;cq('sp'+X,-a);
  if(R.ix.ebL!==undefined){cq('sr'+X,s*(o-Math.PI/2));cq('eb'+X,-s*e)}else{cq('sr'+X,s*o);cq('el'+X,R.eg?Math.PI/2-e:-e)}}
 const G=fk(R,q,RZ(RX(I(),pr),rr),1);
 // ставим опорную стопу на пол и на её место
 const F=R.ft.map((f,i)=>{let y=9,x=0,z=0;for(const c of f.p){const v=vec(G[f.i],c);y=Math.min(y,v[1]);x+=v[0]/4;z+=v[2]/4}return{y,x:x-f.x-of[i][0],z:z-f.z-of[i][1]}}),mn=Math.min(F[0].y,F[1].y);let W=0,dx=0,dz=0;for(const f of F){const w=Math.exp(-(f.y-mn)/.008);W+=w;dx-=w*f.x;dz-=w*f.z}
 // в полёте корпус идёт по параболе от высоты толчка, а ноги свободны
 const y0=p.up*S-mn,y=p.fly>1e-6?Math.max(y0,rigMan(id,{...p,mx:0,fly:0,up:0,spr:0,lL:TE,kL:2*TE,lR:TE,kR:2*TE},g,I()).G[0][13]+p.fly*Math.min(1,S*1.15)):y0;
 const b=T(m,dx/W,y,dz/W);return{R,q,G:G.map(x=>mul(b,x)),foot:F.map(f=>[f.y+y])}}
function rigDog(id,p,g,m){if(p.mx)m=T(m,p.mx,0,0);
 const R=RM.go2,q={},L1=.213,h=.31*cl(p.h,.4,1.12),k=ss(-p.p4,.28,.6),hz=.1934,hx=.0465,d=.0955;
 const pit=p.p4,rh=mix(h+hz*Math.sin(-pit)*0,.3,k),cy=mix(h,rh+hz*Math.sin(-pit),k)+p.up*(1-k),cz=mix(0,-hz+hz*Math.cos(pit),k);
 const body=RZ(RX(T(I(),p.sx*.35,cy,cz),pit),p.rol*.7);
 [['FL',1,1],['FR',-1,1],['RL',1,-1],['RR',-1,-1]].forEach(([n,s,f],i)=>{const[of,li]=foot(g,(i===0||i===3)?0:.5),up=pos(f>0?p.q[i]:p.q[i]);let tg=[s*(hx+d)+of*g.fx*g.w,.022+(li*.075)*g.w+.13*up+p.up*(1-k),f*hz+of*g.fz*g.w+.1*up];
  // в систему корпуса
  const v=sub(tg,[body[12],body[13],body[14]]),x=v[0]*body[0]+v[1]*body[1]+v[2]*body[2]-s*hx,y=v[0]*body[4]+v[1]*body[5]+v[2]*body[6],z=v[0]*body[8]+v[1]*body[9]+v[2]*body[10]-f*hz;
  const r=Math.sqrt(Math.max(x*x+y*y-d*d,.0025)),ab=Math.atan2(x,-y)-Math.atan2(s*d,r),D=cl(Math.hypot(z,r),.12,.42),ca=-(Math.PI-Math.acos(cl((2*L1*L1-D*D)/(2*L1*L1),-1,1)));let th=Math.atan2(-z,r)-ca/2,cc=ca,aa=ab;
  if(f>0&&k>0){th=mix(th,-.35-1.1*p.q[i],k);cc=mix(cc,-1.75+.5*p.q[i],k);aa=mix(aa,0,k)}
  const st=(c,w)=>{const l=R.links[R.ix[c]];q[c]=cl(w,l.lo,l.hi)};st(n+'a',aa);st(n+'t',th);st(n+'c',cc)});
 return{R,q,G:fk(R,q,mul(m,body)),foot:[]}}
