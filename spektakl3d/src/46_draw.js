/* ---------- костюмы по форме корпуса ---------- */
let Q=[];const put=(g,m,c,e=0,sp=.5)=>Q.push([g,m,c,e,sp]);
const W1=[1,1,1];
const talk=r=>{const l=sayNow;return l&&(l[1]===r||l[1]===ALL)};let sayNow=null;
// оболочка вокруг точек: радиус выпуклого контура на каждой высоте; угол 0 = вперёд
function shell(p,{y0=0,y1=1,off=.01,N=16}={}){const b=bbox(p),A=48,ya=b.a[1]+b.h*y0,yb=b.a[1]+b.h*y1,H=(yb-ya)/N*.8+.012,cx=b.c[0],cz=b.c[2];let r=[];
 for(let j=0;j<=N;j++){const y=mix(ya,yb,j/N),q=p.filter(v=>Math.abs(v[1]-y)<H),h=[];for(let i=0;i<A;i++){const s=Math.sin(i/A*TAU),c=Math.cos(i/A*TAU);let m=.01;for(const v of q)m=Math.max(m,(v[0]-cx)*s+(v[2]-cz)*c);h.push(m)}
  r.push(h.map((_,i)=>{let m=9;for(let k=-11;k<=11;k++)m=Math.min(m,h[(i+k+A)%A]/Math.cos(k/A*TAU));return m+off}))}
 for(let n=0;n<2;n++)r=r.map((h,j)=>h.map((x,i)=>.5*x+.15*(r[Math.max(0,j-1)][i]+r[Math.min(N,j+1)][i])+.1*(h[(i+1)%A]+h[(i+A-1)%A])));
 const R=(a,v)=>{const x=((a/TAU*A)%A+A)%A,i=x|0,f=x-i,y=cl(v)*N,j=Math.min(N-1,y|0),g=y-j,q=(J)=>mix(r[J][i],r[J][(i+1)%A],f);return mix(q(j),q(j+1),g)};
 return{b,cx,cz,ya,yb,h:yb-ya,R,pt:(a,v,o=0)=>{const k=R(a,v)+o;return[cx+Math.sin(a)*k,mix(ya,yb,v),cz+Math.cos(a)*k]}}}
Geo.prototype.surf=function(nu,nv,f,c){const e=.004;return this.grid(nu,nv,(u,v)=>{const p=f(u,v),a=sub(f(u+e,v),f(u-e,v)),b=sub(f(u,v+e),f(u,v-e));let n=nrm(crs(a,b));return[p,n]},c)};
const col=(c,e=0)=>[...c,e];
const strip=(g,s,a0,a1,v0,v1,o,c)=>g.surf(Math.max(4,Math.ceil(Math.abs(a1-a0)*14)),Math.max(2,Math.ceil((v1-v0)*34)),(u,v)=>{const p=s.pt(mix(a0,a1,u),mix(v0,v1,v),o+.003);return p},col(c));
const DR={ // ткань, рукава, шерсть, живот, юбка, плащ
 [N]:{c:[.62,.03,.05],sl:1,br:GLD},[S]:{c:[.05,.13,.5],sl:1,br:WHT},[M]:{c:[.34,.6,.92],sl:1,sk:[.34,.6,.92],hem:WHT},[K]:{c:[.11,.1,.12],cape:[.45,.02,.08]},[D]:{c:[.16,.05,.24],sl:1,cape:[.05,.035,.09],br:GLD},
 [MY]:{c:[.7,.12,.2],sl:1,slc:[.86,.84,.8],sk:[.7,.12,.2],hem:[.9,.86,.7],apron:[.88,.87,.83]},[LY]:{c:[.1,.42,.09],sl:1,belly:[.62,.78,.3]},[BE]:{c:[.2,.085,.03],sl:1,fur:1,belly:[.42,.23,.1]},[ZA]:{c:[.1,.28,.62],belly:[.86,.87,.88],br:GLD},[LI]:{c:[.75,.19,.025],sl:1,fur:.6,belly:[.9,.86,.8]},[VO]:{c:[.2,.21,.235],sl:1,fur:1,belly:[.5,.51,.54]}};
SS.forEach(r=>DR[r]=DR[S]);
// мех: перекрывающиеся ряды с рваным краем
const furRows=(g,f,rows,n,c,k=1,seed=1)=>{for(let j=0;j<rows;j++){const v1=1-j/rows,v0=1-(j+1.75)/rows,d=(j*7.3+seed)%1,m=.86+.28*((j*.37+seed*.13)%1);g.surf(n*2,3,(u,v)=>{const w=u*n+d+(j%2)*.5,z=Math.abs(((w%1)+1)%1-.5)*2,q=1-v;return f(u,mix(v1,v0-(z-.5)*.55/rows,q),(.003+.014*q*q)*k)},col(c.map(x=>x*m)))}};
function dress(R,role){const key='dr'+R.id+role;if(memo[key])return memo[key];const o=DR[role],out={};
 const s=R.sT||(R.sT=shell(points(R,R.ti,(n,y)=>!R.hf(n,y)),{off:.009}));
 const g=new Geo(),fl=.16,nz=(a,v)=>.0025*Math.sin(a*9+v*5);
 // v от −fl (подол) до 1 (ворот)
 const body=(u,v)=>{const a=(u-.5)*TAU,w=mix(-fl,1,v),n=ss(w,.86,1);if(w<0){const k=s.R(a,0)*(1+.55*-w)-.35*w*.02+nz(a,w)*2;return[s.cx+Math.sin(a)*k,s.ya+w*s.h,s.cz+Math.cos(a)*k]}const k=mix(s.R(a,w)+nz(a,w),Math.min(s.R(a,1),R.hd.w*.52),n*n);return[s.cx+Math.sin(a)*k,mix(s.ya,s.yb,w)+n*.004,s.cz+Math.cos(a)*k]};
 g.surf(64,30,body,col(o.c));
 if(o.fur){const bw=(u,w,d)=>{const a=(u-.5)*TAU,n=ss(w,.86,1);let k=w<0?s.R(a,0)*(1+.5*-w):mix(s.R(a,w),Math.min(s.R(a,1),R.hd.w*.56),n*n);k+=d+.004;return[s.cx+Math.sin(a)*k,s.ya+w*s.h,s.cz+Math.cos(a)*k]};furRows(g,(u,v,d)=>bw(u,mix(-fl,.98,v),d),9,26,o.c,1.1*R.leg/.6);if(o.belly)furRows(g,(u,v,d)=>bw(.5+(u-.5)*.2,mix(.05,.8,v),d+.006),7,6,o.belly,1.1*R.leg/.6,3)}
 if(o.belly&&!o.fur)strip(g,s,-.62,.62,.04,.86,.008,o.belly);
 if(o.br){for(let i=0;i<4;i++)strip(g,s,-.55,.55,.3+i*.15,.335+i*.15,.013,o.br);for(let i=0;i<4;i++)for(const q of[-1,1])g.ball(.008,.008,.006,col(o.br,.1),s.pt(q*.5,.317+i*.15,.018));strip(g,s,-Math.PI,Math.PI,-.0,.055,.008,role===N||isS(role)?WHT:o.br)}
 if(o.hem&&role===M)strip(g,s,-1,1,.8,.86,.009,WHT);
 if(o.apron)strip(g,s,-.42,.42,.02,.72,.009,o.apron);
 if(o.sk){const rb=Math.max(R.leg*.47,R.hw+.06),L=R.leg*.5,f=(d)=>(u,v)=>{const a=(u-.5)*TAU,r=mix(s.R(a,0)*1.02,rb,Math.pow(cl(v),.55))+.016*Math.sin(a*13)*v+d;return[s.cx+Math.sin(a)*r,s.ya+.02*s.h-L*v,s.cz+Math.cos(a)*r]};g.surf(72,10,f(0),col(o.sk));const h=f(.003);g.surf(72,2,(u,v)=>h(u,.9+.12*v),col(o.hem));if(o.apron){const q=f(.005);g.surf(24,8,(u,v)=>q(.5+(u-.5)*.16,v*.8),col(o.apron))}}
 out.t=g.done();out.s=s;
 if(o.sl)out.a=['L','R'].map((X,i)=>{const bx=R.ix.ebL!==undefined,li=R.ix[bx?'ew'+X:'sy'+X],si=i?-1:1,B0=bx?RZ(I(),si*Math.PI/2):I();let p=points(R,li);if(bx)p=p.map(v=>[-si*-v[1]*-1*1,0,0].length?[v[1]*si,-v[0]*si,v[2]]:v);const a=shell(p,{y0:.06,y1:1,off:.008,N:8}),q=new Geo();q.surf(28,10,(u,v)=>{const t=(u-.5)*TAU,k=a.R(t,v)+.003*Math.sin(v*22+t*2);return[a.cx+Math.sin(t)*k,mix(a.ya,a.yb,v),a.cz+Math.cos(t)*k]},col(o.slc||o.c));if(o.fur)furRows(q,(u,v,d)=>{const t=(u-.5)*TAU,k=a.R(t,v)+d+.002;return[a.cx+Math.sin(t)*k,mix(a.ya,a.yb,v),a.cz+Math.cos(t)*k]},5,13,o.c,.9*R.leg/.6,2);if(o.br)strip(q,a,-Math.PI,Math.PI,0,.09,.005,o.br);return{g:q.done(),i:li,m:B0}});
 if(o.cape)out.cape=new Geo().surf(40,16,(u,v)=>{const a=Math.PI+(u-.5)*2.7,L=s.h*.95+R.leg*.72,k=s.R(a,.93)+.014+v*.16*R.leg+.016*Math.sin(u*30)*v;return[s.cx+Math.sin(a)*k*(1+.12*v),mix(0,-L,v),s.cz+Math.cos(a)*k]},col(o.cape)).done();
 return memo[key]=out}
/* головные уборы: единица = половина ширины головы */
const ear=(k,f)=>geo('ear'+k,f);
function crown(m,r){put(lat('cr'+r,[[r,0],[r*1.12,.55*r]],24),m,GLD,.1,1);for(let i=0;i<7;i++){const a=i/7*TAU,q=T(m,Math.sin(a)*r*1.1,.5*r,Math.cos(a)*r*1.1);put(lat('sp'+r,[[.24*r,0],[0,.8*r]],8),q,GLD,.1,1);put(ball(.12*r,.12*r,.12*r),T(q,0,.8*r,0),i%2?RED:[.3,.7,1],.3)}}
const triEar=(k,h,w)=>ear('t'+k+h+w,g=>g.grid(2,6,(u,v)=>{const x=(u-.5)*w*(1-v),q=1-(u-.5)**2*4;return[[x,h*v,.05*q*(1-v)],nrm([x*2,.1,1])]}).grid(2,6,(u,v)=>{const x=(.5-u)*w*(1-v),q=1-(u-.5)**2*4;return[[x,h*v,-.06*q*(1-v)],nrm([x*2,.1,-1])]}));
function earsOf(role,m,u){ // m: верх головы, u: половина ширины
 const sg=[1,-1],E=(s,x,y,z,r)=>RZ(T(m,s*x*u,y*u,z*u),-s*r);
 if(role===K||isR(role)||role===MY)for(const s of sg){const e=E(s,.82,.5,-.1,.35),c=role===MY?[.42,.4,.43]:GRY;put(ball(.62*u,.68*u,.12*u),e,c,0,.1);put(ball(.42*u,.47*u,.11*u),T(e,0,0,.05*u),PNK,.05,.1)}
 if(role===ZA)for(const s of sg){const e=RX(E(s,.42,1.25,-.1,.16+.04*Math.sin(clockT*2.3+s)),-.12+.06*Math.sin(clockT*3));put(ball(.27*u,1.35*u,.13*u),e,[.86,.86,.88],0,.1);put(ball(.15*u,1.05*u,.11*u),T(e,0,0,.05*u),PNK,.05,.1)}
 if(role===LY){put(ball(1.12*u,.5*u,1.12*u),T(m,0,-.1*u,-.1*u),[.1,.42,.09],0,.3);for(const s of sg){const e=E(s,.55,.42,.35,0);put(ball(.42*u,.42*u,.42*u),e,[.13,.5,.11],0,.4);put(ball(.31*u,.31*u,.2*u),T(e,0,.04*u,.27*u),WHT,.12,.6);put(ball(.15*u,.17*u,.1*u),T(e,0,.04*u,.42*u),BLK,0,.9)}}
 if(role===BE)for(const s of sg){const e=E(s,.88,.32,-.1,.4);put(ball(.58*u,.58*u,.26*u),e,[.2,.085,.03],0,.05);put(ball(.35*u,.35*u,.2*u),T(e,0,0,.1*u),[.5,.28,.14],0,.05)}
 if(role===LI||role===VO)for(const s of sg){const e=E(s,.62,-.05,-.05,.18),c=role===LI?[.75,.19,.025]:[.2,.21,.235];put(triEar(role===LI?'l':'v',1.35,.95),SCL(e,u),c,0,.1);put(triEar('in',.85,.55),SCL(T(e,0,.08*u,.06*u),u),role===LI?[.92,.85,.8]:[.5,.42,.42],0,.1);if(role===LI)put(triEar('tip',.42,.3),SCL(T(e,0,.95*u,.03*u),u),BLK,0,.1)}
}
function tail(role,m,L){const sw=Math.sin(clockT*3.2);let t=m;
 if(role===K||isR(role)||role===MY){for(let i=0;i<8;i++){t=RY(RX(t,i?-.16:.5),.2*Math.sin(clockT*3.5-i*.6));put(cap(.0115,.05),RX(t,Math.PI/2),PNK,0,.2);t=T(t,0,0,-.055)}return}
 if(role===ZA){put(ball(.055,.055,.055),T(m,0,.02,-.03),[.88,.88,.9],0,.05);return}
 if(role===LI||role===VO){const c=role===LI?[.75,.19,.025]:[.2,.21,.235],e=role===LI?[.85,.8,.72]:[.045,.045,.05],w=geo('tail'+role,g=>{
   // пушистый хвост: изогнутая ось и ряды меха
   const ax=x=>[0,.62*x*x+.25*x-.28*x**4,-.86*x],rad=x=>.035+.17*Math.sin(Math.PI*Math.min(1,.06+x*.94))**.85*(1-.22*x),at2=(u,x,d)=>{const p=ax(x),q=nrm(sub(ax(x+.02),ax(x-.02))),n=nrm(crs([1,0,0],q)),t=u*TAU,r=rad(x)+d;return[p[0]+Math.cos(t)*r,p[1]+n[1]*Math.sin(t)*r,p[2]+n[2]*Math.sin(t)*r]};
   g.surf(20,18,(u,v)=>at2(-u,v*.99,0),col(c));for(let j=0;j<11;j++){const x0=j/11,cc=x0>.7?e:c,m=.85+.3*((j*.37)%1);g.surf(30,3,(u,v)=>{const w=u*15+j*.5,z=Math.abs(((w%1)+1)%1-.5)*2;return at2(-u,cl(x0+v*(.17+.05*(1-z)),0,1),.004+.03*v*v)},col(cc.map(y=>y*m)))}});put(w,SCL(RY(RX(m,-.05+.06*Math.sin(clockT*1.7)),.28*sw),L),W1,0,.03)}
}
const FACE={};
function face(R){if(FACE[R.id])return FACE[R.id];const h=R.hd,p=points(R,h.i,R.hf),n=26,Z=[];for(let j=0;j<=n;j++){Z.push([]);for(let i=0;i<=n;i++)Z[j].push(-9)}for(const v of p){const i=Math.round((v[0]-h.a[0])/h.w*n),j=Math.round((v[1]-h.a[1])/h.h*n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const y=Z[j+a];if(y&&y[i+b]!==undefined)y[i+b]=Math.max(y[i+b],v[2])}}
 for(let r=0;r<2;r++){const C=Z.map(y=>y.slice());for(let j=1;j<n;j++)for(let i=1;i<n;i++){let s0=0,c0=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const v=C[j+a][i+b];if(v>-1){s0+=v;c0++}}if(c0)Z[j][i]=Math.max(C[j][i],s0/c0)}}
 const z=(x,y)=>{const i=cl((x-h.a[0])/h.w)*n,j=cl((y-h.a[1])/h.h)*n,a=i|0,b=j|0,q=(J,I2)=>{const v=Z[Math.min(n,J)][Math.min(n,I2)];return v<-1?h.c[2]:v};return mix(mix(q(b,a),q(b,a+1),i-a),mix(q(b+1,a),q(b+1,a+1),i-a),j-b)};return FACE[R.id]={z}}
// светящаяся линия по поверхности лица: точки в долях ширины и высоты головы
function glowLine(R,key,pts,w){return geo('gl'+R.id+key,g=>{const h=R.hd,f=face(R),P=pts.map(([x,y])=>{const X=h.c[0]+x*h.w/2,Y=h.a[1]+y*h.h;return[X,Y,f.z(X,Y)+.0035]});g.surf(P.length-1,1,(u,v)=>{const x=cl(u)*(P.length-1),i=Math.min(P.length-2,x|0),a=P[i],b=P[i+1],k=x-i,d=nrm(sub(b,a)),o=(v-.5)*w;return[mix(a[0],b[0],k)-d[1]*o,mix(a[1],b[1],k)+d[0]*o,mix(a[2],b[2],k)]},[1,1,1,0])})}
const ring=(cx,cy,rx,ry,n=40,a0=0,a1=TAU)=>Array.from({length:n+1},(_,i)=>{const a=mix(a0,a1,i/n);return[cx+rx*Math.sin(a),cy+ry*Math.cos(a)]});
function lights(R,G,role,on){const m=G[R.hd.i],v=talk(role)?.55+.9*Math.abs(Math.sin(clockT*9)+.4*Math.sin(clockT*15)):1,e=2.6*v*mix(.12,1,on),ev=role===K?[1,.08,.05]:null,L=(k,p,w,c)=>put(glowLine(R,k,p,w),m,ev||c,e,0);
 if(R.id==='g1'){L('r',LT.g1[0],.007,[.1,.45,1]);L('l',LT.g1[1],.006,[.25,.65,1])}
 else if(R.id==='x2'){let k=bare?'calm':emo(role,t);if(k==='calm'&&clockT%3.7<.13)k='blink';X2F[k].forEach((p,i)=>put(glowLine(R,k+i,p[0],p[1]),m,ev||p[2]||[.9,.95,1],e*(p[2]&&!ev?.42:1),0))}
 else if(LT[R.id])LT[R.id].forEach((p,i)=>L('e'+i,p[0],p[1],p[2]))}
const eyeL=(x,y,rx,ry)=>[[x,y-ry],[x,y+ry]];
const LT={g1:[ring(0,.5,.62,.36),[[-.45,.62],[.45,.62]]]};
// экран на лице X2: выражение зависит от движения. Номера настоящих выражений AimDK лежат в lico.py
const EMO={powered_off:'sleep',wake_up:'calm',scared:'shock',jump_back:'shock',look_around:'puzzled',listen:'think',sorry:'sad',defeated:'sad',fall_defeated:'sad',low_battery:'charge',menacing_entry:'angry',chest_beat:'angry',air_punches:'angry',throw_slipper:'angry',laugh:'joy',joy_jump:'joy',victory:'joy',fist_up:'joy',peek_left:'puzzled',peek_right:'puzzled',wave_kids:'happy',pose_star:'love',proud:'serious',nervous:'shock',walk_tiny:'happy',walk_proud:'serious',walk_nervous:'puzzled',trot:'happy',flee:'shock',freeze:'shock',scold:'angry',dance_oops:'cute',alone:'sad',shy_big:'cute',carry:'serious',super_jump:'joy',star_jump:'joy',jump_turn:'joy',side_jumps:'joy',squat_dance:'joy',high_kick:'angry',final_pose:'joy',trepak_arms:'joy',trepak_kicks:'joy',cheer:'happy',clap:'happy',horovod:'happy',present_gift:'happy',final_bow:'happy',dance_step:'happy',dance_robot:'happy',dance_wave:'happy',dance_spin:'happy',dance_fairy:'love',waltz:'love',offer_hand:'love',shy:'cute',toy_march:'serious',sabre_up:'serious',on_guard:'serious',fencing:'serious',build:'serious',climb:'serious',conduct:'serious',magic:'serious',cape_bow:'serious',stomp:'serious'};
const EMOR={calm:'спокойствие',sleep:'спит',shock:'испуг',puzzled:'недоумение',think:'думает',sad:'грусть',charge:'разряжен',angry:'злость',joy:'восторг',happy:'радость',love:'обожание',cute:'смущение',serious:'серьёзность'};
const emo=(role,t)=>EMO[moveName(role,t)]||'calm';
const two=(f,w,c)=>[[f(-1),w,c],[f(1),w,c]],PI2=Math.PI/2,smile=[ring(0,.41,.24,.085,24,PI2,3*PI2),.009],AMB=[1,.3,.03],ROS=[1,.16,.3],GRN=[.1,1,.3],
heart=s=>Array.from({length:41},(_,i)=>{const a=i/40*TAU;return[s*.36+.0165*16*Math.sin(a)**3,.58+.0072*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]});
const X2F={calm:two(s=>eyeL(s*.3,.57,0,.09),.018),blink:two(s=>[[s*.32-.15,.56],[s*.32+.15,.56]],.008),sleep:two(s=>ring(s*.35,.58,.2,.055,20,PI2,3*PI2),.008),
 happy:two(s=>ring(s*.35,.53,.2,.11,24,-PI2,PI2),.011),joy:[...two(s=>ring(s*.35,.56,.2,.11,24,-PI2,PI2),.011),smile],
 sad:[...two(s=>[[s*.55,.51],[s*.2,.62]],.011),[ring(0,.37,.17,.06,24,-PI2,PI2),.008]],shock:[...two(s=>ring(s*.35,.6,.18,.11),.008),[ring(0,.39,.08,.045),.008]],
 puzzled:[[ring(-.35,.57,.19,.11),.009],[[[.16,.57],[.54,.57]],.01],[[[.16,.7],[.54,.75]],.008]],think:[...two(s=>eyeL(s*.24+.2,.65,0,.05),.016),[[[-.05,.4],[.26,.4]],.008]],
 angry:[...two(s=>[[s*.58,.67],[s*.18,.55]],.013,AMB),[[[-.18,.41],[.18,.41]],.008,AMB]],serious:two(s=>[[s*.34-.19,.57],[s*.34+.19,.57]],.013),
 love:[...two(s=>heart(s),.009,ROS),[...smile,ROS]],cute:[...two(s=>ring(s*.33,.56,.17,.085,24,-PI2,PI2),.01),...two(s=>[[s*.6-.1,.45],[s*.6+.1,.45]],.01,ROS)],
 charge:[[[[-.4,.46],[-.4,.7],[.4,.7],[.4,.46],[-.41,.46]],.006,GRN],[[[.49,.54],[.49,.62]],.009,GRN],[eyeL(-.27,.58,0,.085),.012,AMB]]};

function drawMan(id,role,p,m,g,on){if(DR[role].sk&&!bare){p.oL=Math.max(p.oL,.3);p.oR=Math.max(p.oR,.3)}const r=rigMan(id,p,g,m),{R,G}=r;R.links.forEach((l,i)=>{if(l.ni)put(l.g,SCL(G[i],R.q),W1,0,.5)});lights(R,G,role,on);if(bare)return r;
 const d=dress(R,role),o=DR[role],B=G[R.ti];put(d.t,B,W1,0,o.fur?.02:.12);if(d.a)for(const a of d.a)put(a.g,mul(G[a.i],a.m),W1,0,o.fur?.02:.12);
 if(d.cape)put(d.cape,RX(T(B,0,d.s.ya+d.s.h*.95,0),.06+.22*Math.abs(p.tw)+.05*Math.sin(clockT*2.1)+.12*g.w),W1,0,.1);
 const h=R.hd,u=h.w/2,top=T(G[h.i],h.c[0],h.b[1],h.c[2]),zs=h.d/h.w;
 if(o.sl===1&&(role===N||isS(role)))for(const s of[1,-1]){const q=T(B,0,0,0),pt=d.s.pt(s*Math.PI/2,.9,.004);put(rbox(.09,.022,.11,.01),T(q,pt[0]-s*.02,pt[1]+.012,pt[2]),GLD,0,1)}
 if(role===N||isS(role)){const c=role===N?BLK:[.04,.1,.4],q=SCL(T(top,0,-.18*h.h,-.06*u),u,u,u*zs);put(lat('shako',[[1.06,0],[1.2,1.75],[1.26,1.75],[1.26,1.9],[0,1.9]],28),q,c,0,.35);put(lat('band',[[1.1,.05],[1.13,.32]],28),q,GLD,.05,1);put(lat('band2',[[1.21,1.6],[1.24,1.76]],28),q,GLD,.05,1);put(ball(.28,.28,.1),T(q,0,.95,1.13),GLD,.1,1);put(lat('plume',[[.1,0],[.3,.4],[.24,1.1],[0,1.45]],12),T(q,0,1.7,.95),role===N?WHT:RED,.05,.1);put(geo('peak',a=>a.grid(20,3,(x,v)=>{const t=(x-.5)*2.2,k=mix(1.04,1.62,v);return[[Math.sin(t)*k,.04-.16*v*v,Math.cos(t)*k],[0,1,.2]]})),q,BLK,0,.9)}
 if(role===M){for(const s of[1,-1])put(ball(.62*u,.4*u,.24*u),RZ(T(top,s*.55*u,.12*u,.1*u),s*.35),RED,.03,.3);put(ball(.22*u,.24*u,.28*u),T(top,0,.08*u,.12*u),[.4,.01,.04],0,.3)}
 if(role===K)crown(T(top,0,-.02,0),u*.92);
 if(role===D){const q=SCL(T(top,0,-.1*h.h,-.05*u),u,u,u*Math.min(zs,1.15));put(lat('hat',[[1.95,0],[1.98,.08],[1.1,.12],[1.02,2.1],[1.05,2.2],[0,2.2]],28),q,[.018,.016,.02],0,.5);put(lat('hatb',[[1.11,.14],[1.09,.5]],28),q,PUR,.02,.3)}
 if(moveName(role,t)==='carry'){const L=R.leg;put(cap(.07*L,1.5*L),RZ(T(mul(B,I()),.75*L,d.s.ya+d.s.h*.45,.42*L),-Math.PI/2),[.62,.36,.16],0,.7);for(const s of[1,-1])put(lat('spil',[[.071,0],[0,.002]],14),SCL(RZ(T(B,s*.822*L,d.s.ya+d.s.h*.45,.42*L),-s*Math.PI/2),L),[.94,.74,.46],.02,.8)}
 earsOf(role,top,u);
 if([MY,ZA,LI,VO].includes(role)){const q=d.s.pt(Math.PI,0,o.sk?R.leg*.18:.0);tail(role,T(B,0,q[1]-(o.sk?R.leg*.12:.02),q[2]-(o.sk?.03:0)),R.leg*.62)}
 if(role===N&&(SC[scene(t)].fight||/sabre|fencing/.test(moveName(role,t))))sabre(R,G);
 return r}
// сабля Щелкунчика: в правой кисти, вдоль предплечья
const HAND={};
function handOf(R){if(HAND[R.id])return HAND[R.id];const Z=fk(R,{},I()),ei=R.ix.elR??R.ix.ebR;let best=[0];const e=Z[ei].slice(12,15);R.links.forEach((l,i)=>{let q=i;while(q!==undefined&&q!==ei)q=R.links[q].p;if(q===undefined||!l.ni)return;for(const v of points(R,i)){const w=vec(Z[i],v),d=Math.hypot(...sub(w,e));if(d>best[0])best=[d,i,v,w]}});const inv=(m,d)=>[d[0]*m[0]+d[1]*m[1]+d[2]*m[2],d[0]*m[4]+d[1]*m[5]+d[2]*m[6],d[0]*m[8]+d[1]*m[9]+d[2]*m[10]],dir=nrm(inv(Z[best[1]],sub(best[3],e)));return HAND[R.id]={i:best[1],p:best[2].map((x,j)=>x-dir[j]*.055),d:dir}}
function sabre(R,G){const h=handOf(R),y=h.d,x=nrm(crs(y,Math.abs(y[1])<.9?[0,1,0]:[1,0,0])),z=crs(x,y),L=R.leg*.95,m=mul(G[h.i],[...x,0,...y,0,...z,0,...h.p,1]);put(rbox(.1,.016,.05,.007),T(m,0,.045,0),GLD,0,1);put(cap(.011,.06),T(m,0,.03,0),BLK);put(geo('blade',g=>g.surf(3,14,(u,v)=>[(u-.5)*.028*(1-.75*v**6)+.05*v*v,.05+v,.0025],[1,1,1,0]).surf(3,14,(u,v)=>[(.5-u)*.028*(1-.75*v**6)+.05*v*v,.05+v,-.0025],[1,1,1,0])),SCL(m,1,L,1),[.8,.82,.86],.05,1)}
function drawDog(id,role,p,m,g,on){const r=rigDog(id,p,g,m),{R,G}=r,B=G[0];R.links.forEach((l,i)=>{if(l.ni)put(l.g,SCL(G[i],R.q),W1,0,.5)});
 const v=talk(role)?.5+Math.abs(Math.sin(clockT*9)):1;put(rbox(.052,.02,.012,.006),T(B,0,.045,R.bb.b[2]-.012),[.95,.98,1],1.8*v*mix(.15,1,on),0);if(bare)return r;
 const o=DR[role]||{},y=R.bb.b[1],h=T(B,0,y+.002,R.bb.b[2]-.1);
 earsOf(role===K?R:role,RX(T(h,0,-.012,0),-.1),.085);if(role===K)crown(T(h,0,.0,.0),.062);
 tail(role,T(B,0,.03,R.bb.a[2]+.03),.3);
 if(!isR(role)){const c=o.cape||o.c;put(geo('dcape'+role,q=>{if(o.fur)furRows(q,(u,w,d)=>{const x=(u-.5)*2,n=nrm([x*2.2*Math.abs(x),1,0]);return[x*.13+n[0]*d*1.6,y+.016-Math.abs(x)**3*.12+n[1]*d*1.6,mix(-.22,.13,w)]},8,13,c,.9);return q.surf(20,12,(u,w)=>{const x=(u-.5)*2,k=.004*Math.sin(u*25);return[x*.128,y+.014-Math.abs(x)**3*.115+k,mix(.13,-.2,w)]},col(c)).surf(20,1,(u,w)=>{const x=(u-.5)*2;return[x*.13,y+.018-Math.abs(x)**3*.117,mix(.135,.115,w)]},col(o.hem||o.belly||GLD))}),B,W1,0,o.fur?.03:.1)}
 return r}
let bare=false;
