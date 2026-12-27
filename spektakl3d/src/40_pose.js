/* ---------- движения ---------- */

const RED=[.72,.05,.08],GLD=[1,.68,.2],BLK=[.03,.03,.035],BLU=[.12,.28,.75],SKY=[.42,.68,.98],GRY=[.3,.27,.3],PNK=[.95,.55,.6],PUR=[.24,.08,.32],WHT=[.95,.95,.95];
const POSE=()=>({pit:0,rol:0,tw:0,hx:0,hy:0,aL:.05,oL:.14,eL:.3,aR:.05,oR:.14,eR:.3,lL:.08,kL:.16,lR:.08,kR:.16,sL:0,sR:0,up:0,h:1,p4:0,q:[0,0,0,0],sx:0,mx:0,fly:0,spr:0});
const lerpP=(a,b,k)=>{const o={};for(const i in a)o[i]=i==='q'?a.q.map((x,j)=>mix(x,b.q[j],k)):mix(a[i],b[i],k);return o};
const O=(t,p,f=0)=>Math.sin((t/p+f)*TAU),pos=x=>x>0?x:0;
const bowP=(p,k)=>{p.pit=.62*k;p.hx=.25*k;p.lL=p.lR=.08+.1*k;p.kL=p.kR=.16+.12*k};
const down=(p,k)=>{p.lL=mix(p.lL,1.25,k);p.kL=mix(p.kL,2.1,k);p.lR=mix(p.lR,1.05,k);p.kR=mix(p.kR,2.1,k);p.pit=mix(p.pit,.45,k);p.hx=mix(p.hx,.6,k);p.aL=mix(p.aL,.5,k);p.aR=mix(p.aR,.5,k);p.h=mix(p.h,.45,k);p.p4=mix(p.p4,.12,k)};
// прыжки: присед, толчок, полёт по параболе, приземление с приседом. Стопы отрываются при слегка согнутых ногах (TE)
const GR=9.81/2,TE=.42,DE=Math.cos(.08)-Math.cos(.85),CE=(Math.cos(.08)-Math.cos(TE))/DE;
const squat=(p,c)=>{const a=Math.acos(Math.cos(.08)-c*DE);p.lL=p.lR=a;p.kL=p.kR=2*a;p.pit+=.36*c;p.h=1-.4*c};
// N прыжков подряд: w — подготовка, f — полёт, s — пауза в приседе. Возвращает фазу: x от начала толчка, air — дуга полёта, c — присед
const hops=(p,t,{N,f,s,w=.6,d=.98,l=.9,tp=.2,tl=.17})=>{const P=tp+f+tl+s,n=Math.min(N-1,Math.max(0,Math.floor((t-w)/P))),x=t-w-n*P;let c,air=0,u=0,h=0;
 if(x<0)c=d*ss(t,0,w-.08);else if(x<tp)c=CE+(d-CE)*(1-(x/tp)**2);else if(x<tp+f){c=CE;u=(x-tp)/f;air=Math.sin(u*Math.PI);h=GR*(x-tp)*(tp+f-x)}
 else if(x<tp+f+tl)c=CE+(l-CE)*(1-(1-(x-tp-f)/tl)**2);else if(n<N-1)c=mix(l,d,ss(x,tp+f+tl,P));else c=l*(1-ss(x,tp+f+tl,tp+f+tl+.5));
 squat(p,c);p.fly=h;if(dogUp)p.up=h;return{x,n,u,c,air}};
const tuck=(p,k)=>{p.lL+=.6*k;p.lR+=.6*k;p.kL+=1.05*k;p.kR+=1.05*k;p.q=[k,k,.7*k,.7*k]};
const SIDE=[0,1,-1,1];
// взгляд дёргается в стороны и замирает
const dart=(t,p,a)=>{const n=Math.floor(t/p),h=k=>a*[.2,-1,.6,-.3,1,-.7,.1,.8][((k%8)+8)%8];return mix(h(n-1),h(n),ss((t/p-n)*3.2))};
const peekP=(p,t,s)=>{const k=ss(t,0,.5),w=O(t,1.9);p.sx=s*.2*k;p.rol=-s*(.22+.03*w)*k;p.pit=.1*k;p.hx=-.05*k;p.hy=.3*O(t,2.6)*k;p.lL=p.lR=.08+.14*k;p.kL=p.kR=.16+.28*k;const a=mix(.05,1.05,k),o=mix(.14,.45,k),e=mix(.3,1.85+.12*w,k);if(s>0){p.aL=a;p.oL=o;p.eL=e;p.aR=.35*k;p.eR=.3+.6*k}else{p.aR=a;p.oR=o;p.eR=e;p.aL=.35*k;p.eL=.3+.6*k}p.h=1-.15*k;p.p4=-.12*k};
const MV={
 peek_left(p,t){peekP(p,t,1)},peek_right(p,t){peekP(p,t,-1)},
 wave_kids(p,t){const k=ss(t,0,.4),w=O(t,.75);p.oR=mix(.14,2.25+.12*w,k);p.aR=.25*k;p.eR=mix(.3,.45+.4*w,k);p.aL=.25;p.oL=.3;p.eL=.7+.2*O(t,1.5);p.tw=.22*O(t,4.4)*k;p.hy=.35*O(t,4.4)*k;p.rol=.05*O(t,1.5);p.h=1+.05*O(t,.75);p.p4=-.3*k;p.q=[k*(.6+.4*w),0,0,0]},
 pose_star(p,t){const k=ss(t,0,.3),c=.5+.5*O(t,1.6);p.aR=mix(.05,2.65,k);p.oR=mix(.14,.4,k);p.eR=mix(.3,.2+.25*c,k);p.aL=-.2*k;p.oL=mix(.14,.75,k);p.eL=mix(.3,1.75,k);p.lL=.08+.24*k;p.kL=.16+.2*k;p.tw=.22*k;p.pit=-.08*k;p.hx=-.12*k;p.hy=.25*O(t,2.4);p.sx=-.05*k;p.h=1.05;p.p4=-.4*k;p.q=[.9*k,.2*k,0,0]},
 proud(p,t){const s=O(t,3.4),c=.5+.5*O(t,2.6);p.aL=-.15;p.oL=.7;p.eL=1.7;p.aR=.3+.35*c;p.oR=.3+.15*s;p.eR=.7+.5*c;p.pit=-.05;p.hx=-.1;p.hy=.4*O(t,4.6);p.rol=.05*s;p.sx=.05*s;p.tw=.1*O(t,4.6);p.lL=.12+.14*pos(s);p.kL=.24+.2*pos(s);p.lR=.12+.14*pos(-s);p.kR=.24+.2*pos(-s);p.h=1+.04*c;p.p4=-.08},
 nervous(p,t){const s=O(t,.9);p.aL=.85+.08*s;p.aR=.85-.08*s;p.oL=p.oR=.12;p.eL=p.eR=1.95;p.hy=dart(t,.85,.7);p.tw=.12*dart(t,.85,1);p.pit=.08;p.rol=.04*s;p.sx=.05*s;p.lL=.15+.22*pos(s);p.kL=.3+.4*pos(s);p.lR=.15+.22*pos(-s);p.kR=.3+.4*pos(-s);p.h=.9+.04*s;p.p4=.05},
 walk_tiny(p,t){const s=O(t,.62);p.aL=.45+.35*s;p.aR=.45-.35*s;p.oL=p.oR=.35;p.eL=p.eR=1.35;p.tw=.14*s;p.rol=.05*s;p.hy=.3*O(t,2.1);p.h=1+.04*Math.abs(s);p.p4=.05*s},
 walk_proud(p,t){const s=O(t,1.15);p.aL=.05+.55*s;p.aR=.05-.55*s;p.oL=p.oR=.3;p.eL=p.eR=.5;p.pit=-.07;p.hx=-.13;p.hy=.3*O(t,3.1);p.tw=.14*s;p.rol=.06*s;p.h=1.05;p.p4=-.08+.04*s},
 walk_nervous(p,t){const s=O(t,.7);p.aL=.8+.1*s;p.aR=.8-.1*s;p.oL=p.oR=.1;p.eL=p.eR=1.95;p.pit=.16;p.hy=dart(t,.7,.8);p.tw=.1*s;p.h=.85;p.p4=.06},
 trot(p,t){const s=O(t,.5),c=Math.abs(s);p.aL=.9+.25*s;p.aR=.9-.25*s;p.oL=p.oR=.2;p.eL=p.eR=1.3;p.pit=.1;p.rol=.04*s;p.hy=.25*O(t,1.7);p.h=.95+.12*c;p.p4=.09*s;p.up=dogUp*.02*c},
 flee(p,t){const k=ss(t,0,.25),s=O(t,.55);p.aL=mix(.05,2.45+.25*s,k);p.aR=mix(.05,2.45-.25*s,k);p.oL=p.oR=.14+.1*k;p.eL=p.eR=mix(.3,.6,k);p.pit=.12*k;p.hy=.25*O(t,1.1);p.tw=.1*s;p.h=.95+.08*Math.abs(s);p.p4=.08*s},
 freeze(p,t){const k=ss(t,0,.18);p.aL=.55*k;p.aR=.75*k;p.oL=p.oR=.14+.35*k;p.eL=.3+.9*k;p.eR=.3+1.1*k;p.pit=-.08*k;p.hx=-.08*k;p.lL=.08+.1*k;p.kL=.16+.2*k;p.lR=.08+.04*k;p.kR=.16+.14*k;p.h=1-.08*k;p.p4=-.08*k},
 scold(p,t){const k=ss(t,0,.35),w=O(t,.5);p.aR=mix(.05,1.35,k);p.oR=.16;p.eR=mix(.3,1.45+.35*w,k);p.aL=-.15*k;p.oL=mix(.14,.7,k);p.eL=mix(.3,1.7,k);p.pit=.09*k;p.hx=.06*w*k;p.tw=.1*k;p.rol=.03*w;p.h=1.03;p.p4=-.25*k;p.q=[k*(.6+.4*w),0,0,0]},
 dance_oops(p,t){const d=ss(t,2,2.5)*(1-ss(t,4.2,4.6));MV.dance_spin(p,t);p.oL=mix(p.oL,.5,d);p.oR=mix(p.oR,.5,d);p.eL=mix(p.eL,1.5,d);p.eR=mix(p.eR,1.5,d);p.aL=mix(p.aL,.5,d);p.aR=mix(p.aR,.5,d);p.hy=d*dart(t,.6,.8);for(const i of['lL','lR'])p[i]=mix(p[i],.12,d);for(const i of['kL','kR'])p[i]=mix(p[i],.24,d)},
 alone(p,t){const k=ss(t,0,1.6),s=O(t,4.2);p.hx=.55*k;p.pit=.27*k+.02*s;p.aL=p.aR=.02+.05*k;p.oL=p.oR=.12;p.eL=p.eR=.2;p.lL=p.lR=.1+.18*k;p.kL=p.kR=.2+.32*k;p.rol=.03*s;p.sx=.03*s;p.hy=.1*O(t,5.5);p.h=1-.28*k;p.p4=.12*k},
 shy_big(p,t){const s=O(t,2.4);p.aL=.62+.08*s;p.aR=.62-.08*s;p.oL=p.oR=.02;p.eL=1.3+.15*s;p.eR=1.3-.15*s;p.hx=.22;p.hy=.2*s;p.tw=.12*s;p.rol=.06*s;p.sx=.06*s;p.lL=.12+.12*pos(s);p.kL=.24+.2*pos(s);p.lR=.12+.12*pos(-s);p.kR=.24+.2*pos(-s);p.h=.92;p.p4=.1},
 carry(p,t){const s=O(t,.9);p.aL=p.aR=1.05+.04*s;p.oL=p.oR=.16;p.eL=p.eR=.75;p.pit=-.05;p.rol=.05*s;p.tw=.05*s;p.lL=p.lR=.16;p.kL=p.kR=.32;p.h=.95+.04*s;p.p4=.03*s},
 super_jump(p,t){const j=hops(p,t%2.4,{N:1,f:.38,s:0,w:.6}),up=ss(j.x,-.02,.42)*(1-ss(j.x,.62,1.2)),bk=ss(j.x,-.55,-.1)*(1-ss(j.x,-.04,.3));tuck(p,j.air**1.5);p.aL=p.aR=.1-.65*bk+2.5*up;p.oL=p.oR=.16+.12*up;p.eL=p.eR=.35+.3*bk-.2*up;p.hx=.12*j.c-.2*up;p.p4=-.3*j.air},
 star_jump(p,t){const j=hops(p,t,{N:3,f:.34,s:.25}),o=ss(j.x,.04,.36)*(1-ss(j.x,.42,.78)),c=j.c*(1-o);p.spr=.42*j.air;p.aL=p.aR=.15+.7*c;p.oL=p.oR=mix(.14,2,o);p.eL=p.eR=.15+.9*c;p.hx=-.15*o;p.q=[j.air,j.air,j.air,j.air]},
 jump_turn(p,t){const j=hops(p,t,{N:3,f:.38,s:.2}),k=ss(j.c,.1,.8)*(j.air?1:1);tuck(p,.4*j.air);const g=Math.max(k*.7,j.air);p.aL=p.aR=mix(.15,.95,g);p.oL=p.oR=mix(.3,.1,g);p.eL=p.eR=mix(.4,1.8,g);p.tw=.2*j.air},
 side_jumps(p,t){const n=Math.min(8,Math.floor(t/.65)),x=t-n*.65,a=SIDE[n%4]*.17,b=SIDE[(n+1)%4]*.17,D=.83;let c,u=0,h=0;
  if(x<.17)c=n?CE+(D-CE)*(1-(1-x/.17)**2):D*ss(x,0,.17);else if(n>7)c=D*(1-ss(x,.17,.65));else if(x<.35)c=CE+(D-CE)*(1-((x-.17)/.18)**2);else{c=CE;u=(x-.35)/.3;h=GR*(x-.35)*(.65-x)}
  squat(p,c);p.fly=h;if(dogUp)p.up=h;const y=Math.sin(u*Math.PI),e=Math.sign(b-a);tuck(p,.3*y);p.mx=n>7?0:mix(a,b,u);p.rol=-.1*e*y;p.aL=.5+.45*e*(2*u-1)*(y>0?1:0)*y;p.aR=1-p.aL;p.oL=p.oR=.3+.6*y;p.eL=p.eR=.9-.4*y},
 high_kick(p,t){const n=Math.floor(t/2),x=t-n*2,L=n%2,w=ss(x,0,.42)*(1-ss(x,1.6,2)),m=ss(x,.4,.68)*(1-ss(x,1.2,1.55)),e=ss(x,.66,.85)*(1-ss(x,.98,1.18)),A=.08+1.2*m+.3*e,K=.16+1.65*m*(1-e)-.06*e;p.sx=(L?-1:1)*.15*w;p.lL=p.lR=.08+.1*w;p.kL=p.kR=.16+.2*w;if(L){p.lL=A;p.kL=K}else{p.lR=A;p.kR=K}p.pit=-.2*e;p.aL=p.aR=.15+.8*w;p.eL=p.eR=.4+1.35*w;p.oL=p.oR=.14+.12*w;if(L){p.aR+=.5*e;p.eR-=1.5*e}else{p.aL+=.5*e;p.eL-=1.5*e}p.tw=(L?-1:1)*.25*e;const M=ss(x,.05,.7)*(1-ss(x,1.25,1.95));p.p4=-.85*M;p.up=dogUp*.12*M;p.q=L?[M*(.7+.5*O(t,.8)),.5*M,0,0]:[.5*M,M*(.7+.5*O(t,.8)),0,0]},
 squat_dance(p,t){const n=t/(B*4),k=Math.floor(n),x=n-k,c=x<.5?Math.sin(x*TAU)**2:0,e=x<.5?0:Math.sin((x-.5)*TAU)**2,L=k%2;squat(p,.95*c);p.sx=(L?-1:1)*.14*e;if(L){p.lL+=.8*e;p.kL-=.08*e}else{p.lR+=.8*e;p.kR-=.08*e}p.pit-=.1*e;p.aL=p.aR=mix(1.2,.15,e);p.oL=p.oR=mix(.12,1.4,e);p.eL=p.eR=mix(1.75,.2,e);p.hy=(L?.25:-.25)*e;p.q=L?[e,0,0,0]:[0,e,0,0];p.p4=-.2*e},
 idle(p,t){const s=O(t,3.2);p.rol=.045*s;p.sx=.03*s;p.pit=.03*O(t,2.3);p.hy=.3*O(t,5.1);p.hx=.06*O(t,1.7);p.aL=.1+.12*O(t,2.9);p.aR=.1-.12*O(t,2.9);p.eL=p.eR=.5;p.lL=.12+.08*pos(s);p.kL=.24+.16*pos(s);p.lR=.12+.08*pos(-s);p.kR=.24+.16*pos(-s);p.h=1+.03*O(t,1.6);p.p4=.04*O(t,3)},
 talk(p,t,u,big=1){const a=O(t,1.5),b=O(t,1.1,.3);p.aR=.75+.45*a*big;p.oR=.3+.25*b*big;p.eR=1.15+.45*b;p.aL=.45+.4*b*big;p.oL=.3+.2*a;p.eL=1.2-.4*a;p.tw=.16*a;p.pit=.07+.05*b;p.hx=.13*O(t,.62);p.hy=.18*O(t,1.9);p.rol=.04*a;p.lL=.15;p.kL=.3;p.h=1+.06*a;p.p4=-.14+.08*b;p.q=[.2*pos(a),.2*pos(-a),0,0]},
 powered_off(p){p.hx=.7;p.pit=.3;p.aL=p.aR=-.2;p.eL=p.eR=.1;p.lL=p.lR=.35;p.kL=p.kR=.75;p.h=.6;p.p4=.1},
 wake_up(p,t,u){const q=x=>{const k=Math.floor(x);return k+ss((x-k)*2.2)},k=cl(q(t*1.6)/4);const a=POSE();MV.powered_off(a);for(const i of['hx','pit','aL','aR','eL','eR','lL','lR','kL','kR','h','p4'])p[i]=mix(a[i],p[i],k);p.hy=.55*Math.sin(q(t*1.6)*2)*(t<3.2?1:0);const j=ss(t,1.1,1.4)*(1-ss(t,3,3.6));p.oL=mix(p.oL,1.45,j);p.oR=mix(p.oR,1.45,j);p.eL=mix(p.eL,1.5*(Math.floor(t*2)%2),j);p.eR=mix(p.eR,1.5*(Math.floor(t*2+1)%2),j)},
 magic(p,t){const a=O(t,1.8);p.aL=p.aR=1.35+.35*a;p.oL=.55+.4*O(t,1.8,.25);p.oR=.55-.4*O(t,1.8,.25);p.eL=.5-.3*a;p.eR=.5+.3*a;p.tw=.3*O(t,3.6);p.pit=.1*a;p.lL=.3;p.kL=.5;p.hy=.3*O(t,3.6)},
 look_around(p,t){MV.idle(p,t);const a=O(t,3.4);p.hy=.85*a;p.tw=.4*a;p.aL=.6;p.aR=.6;p.eL=p.eR=1.6;p.pit=.06},
 joy_jump(p,t){const f=(t/B)%1,j=Math.sin(f*Math.PI);p.up=.075*j;p.kL=p.kR=.16+.5*(1-j);p.lL=p.lR=.08+.25*(1-j);p.oL=p.oR=2.3+.35*j;p.eL=p.eR=.35+.5*(1-j);p.aL=p.aR=.15;p.rol=.07*O(t,B*4);p.h=1.05;p.p4=-.12*O(t,B);p.q=[.3*j,.3*j,0,0]},
 clap(p,t){beat(p,t,.35);const c=.5+.5*Math.cos(t/B*TAU);p.aL=p.aR=1.25;p.oL=p.oR=.42-.5*c;p.eL=p.eR=.95;p.rol=.09*O(t,B*4);p.tw=.12*O(t,B*4);dogBeat(p,t)},
 cheer(p,t){beat(p,t,.4);const s=O(t,B*2);p.aL=1.5+.8*pos(s);p.aR=1.5+.8*pos(-s);p.eL=1.6-1.1*pos(s);p.eR=1.6-1.1*pos(-s);p.tw=.2*s;dogBeat(p,t)},
 victory(p,t){MV.joy_jump(p,t);p.aR=2.9;p.oR=.2;p.eR=.1;p.oL=.8;p.eL=1.8},
 laugh(p,t){const s=O(t,.36);p.pit=-.2+.06*s;p.hx=-.3+.1*s;p.oL=p.oR=.75;p.eL=p.eR=1.9;p.aL=p.aR=-.15+.08*s;p.lL=.25;p.kL=.35;p.lR=-.05;p.kR=.2;p.rol=.06*O(t,1.8);p.h=1.05;p.p4=-.2+.07*s},
 chest_beat(p,t){const s=O(t,.8);p.aL=.75;p.aR=.75;p.oL=.25+.5*pos(s);p.oR=.25+.5*pos(-s);p.eL=2.1-.5*pos(s);p.eR=2.1-.5*pos(-s);p.pit=-.08;p.tw=.2*s;p.rol=.06*s;p.lL=.3;p.kL=.5;p.lR=.2;p.kR=.5;p.h=1.08;p.p4=-.2;p.q=[.6*pos(s),.6*pos(-s),0,0]},
 hind_legs(p,t){const k=ss(t,0,.5),s=O(t,.7);p.p4=-.85*k;p.up=.12*k;p.q=[k*(.9+.5*s),k*(.9-.5*s),0,0];p.hx=.6*k;p.hy=.4*O(t,1.6)},
 sabre_up(p,t){const k=ss(t,0,.4);p.aR=.3+2.6*k;p.oR=.2;p.eR=.1;p.aL=-.3;p.oL=.6;p.eL=1.3;p.lL=.35*k+.08;p.kL=.45*k+.16;p.lR=-.1;p.kR=.2;p.pit=-.06+.03*O(t,.8);p.tw=-.15},
 low_battery(p,t,u){const a=POSE();MV.powered_off(a);const k=ss(t,0,3.6);for(const i in a)if(i!=='q')p[i]=mix(p[i],a[i],k);p.kL=p.kR=mix(.2,1.25,k);p.lL=p.lR=mix(.1,.6,k);const j=(Math.sin(t*9)>.55?1:0)*(1-.5*k);p.hy=.35*j;p.oR+=.5*j;p.eR+=.6*j;p.rol=.06*O(t,1.1)},
 fall_defeated(p,t){const k=ss(t,.1,1.1);p.pit=-.2*Math.sin(cl(t/.7)*Math.PI);p.oL=p.oR=1.2*(1-k);down(p,k);p.rol=.05*O(t,.5)*(1-ss(t,1,3));if(t>2.5){p.hy=.4*O(t,1);p.aR=mix(p.aR,1.4,.5+.5*O(t,1.4))}},
 shy(p,t){const k=ss(t,0,1.2);down(p,1-k);if(k===1){p.aL=p.aR=.65;p.oL=p.oR=-.02;p.eL=1.25+.15*O(t,.7);p.eR=1.25-.15*O(t,.7);p.hx=.3;p.hy=.25*O(t,2);p.rol=.09*O(t,1.6)}},
 offer_hand(p,t){const k=ss(t,0,.7);p.aR=.2+1.15*k;p.eR=.25;p.oR=.15;p.aL=.3;p.eL=1.3*k;p.pit=.1*k;p.hx=.05},
 dance_step(p,t){const a=O(t,B*4),c=t/B%2,j=Math.exp(-(((c-1)/.22)**2));beat(p,t,.55);p.sx=.22*a;p.rol=.13*O(t,B*4,.12);p.tw=.25*a;p.aL=.55+.6*a;p.aR=.55-.6*a;p.oL=.55;p.oR=.55;p.eL=p.eR=1.1;p.aL=mix(p.aL,1.5,j);p.aR=mix(p.aR,1.5,j);p.oL=mix(p.oL,-.06,j);p.oR=mix(p.oR,-.06,j);p.eL=mix(p.eL,.9,j);p.eR=mix(p.eR,.9,j);p.hy=-.3*a;const s=O(t,B*4,.25);p.lL+=.45*pos(s);p.kL+=.7*pos(s);p.lR+=.45*pos(-s);p.kR+=.7*pos(-s);dogBeat(p,t)},
 dance_robot(p,t){const A=[[1.57,.1,1.57,0,1.3,0,.35],[0,1.4,1.5,0,1.4,1.5,-.35],[0,1.4,-0,1.57,.1,1.57,.5],[2.7,.2,.2,.1,.5,1.6,-.5],[.1,.5,1.6,2.7,.2,.2,.5],[1.57,.05,0,1.57,.05,0,0],[1.57,.6,1.57,1.57,.6,1.57,.4],[0,2.2,.6,0,2.2,.6,0]],n=t/B,k=Math.floor(n),w=ss((n-k)*1.75),a=A[k%8],b=A[(k+7)%8],f=i=>mix(b[i],a[i],w);p.aL=f(0);p.oL=f(1);p.eL=f(2);p.aR=f(3);p.oR=f(4);p.eR=f(5);p.tw=f(6)*.7;p.hy=-f(6)*1.2;const d=k%2?1:-1,e=mix(-d,d,w);p.rol=.08*e;p.lL=.12+.2*pos(e);p.kL=.24+.5*pos(e);p.lR=.12+.2*pos(-e);p.kR=.24+.5*pos(-e);p.sx=.1*e;p.h=.95+.1*e;p.p4=.18*e;p.rol*=1;p.q=[.5*pos(e),.5*pos(-e),0,0]},
 dance_wave(p,t,u,x=0){const w=t/(B*4)*TAU-x*.55,f=d=>Math.sin(w-d);p.oL=1.4+.75*f(0);p.eL=.35+.55*f(.9);p.oR=1.4+.75*f(2.4);p.eR=.35+.55*f(3.3);p.aL=p.aR=.12;p.rol=.17*f(1.2);p.tw=.2*f(.6);p.sx=.14*f(1.2);p.hy=.35*f(.2);beat(p,t,.35);p.lL+=.2*pos(f(1.2));p.kL+=.35*pos(f(1.2));p.lR+=.2*pos(-f(1.2));p.kR+=.35*pos(-f(1.2));p.p4=.3*f(0);p.h=.95+.12*f(1);p.q=[.35*pos(f(0)),.35*pos(f(0)),0,0]},
 dance_spin(p,t,u){beat(p,t,.3);p.oL=2.2;p.oR=2.2;p.eL=p.eR=.4;p.aL=p.aR=.1;const s=O(t,B*2);p.lL+=.4*pos(s);p.kL+=.7*pos(s);p.lR+=.4*pos(-s);p.kR+=.7*pos(-s);dogBeat(p,t)},
 trepak_kicks(p,t){const n=t/B,k=Math.floor(n),j=Math.sin((n-k)*Math.PI),l=k%2;p.aL=p.aR=1.2;p.oL=p.oR=.12;p.eL=p.eR=1.75;p.pit=-.1;p.up=.035*j;p.kL=p.kR=.95-.2*j;p.lL=p.lR=.5-.1*j;if(l){p.lL=mix(.5,1.35,j);p.kL=mix(.95,.1,j)}else{p.lR=mix(.5,1.35,j);p.kR=mix(.95,.1,j)}p.rol=.06*(l?-j:j);p.hy=.2*O(t,B*8);p.h=.9+.15*j;p.p4=-.3*j;p.q=l?[1.1*j,0,0,0]:[0,1.1*j,0,0]},
 waltz(p,t){const s=O(t,B*6),r=Math.abs(O(t,B*6));p.aL=1.15;p.oL=.75;p.eL=.75;p.aR=1.1;p.oR=.45;p.eR=.95;p.rol=.13*s;p.tw=.1*s;p.lL=.1+.35*pos(s);p.kL=.2+.55*pos(s);p.lR=.1+.35*pos(-s);p.kR=.2+.55*pos(-s);p.up=.02*r;p.hy=.2*s;p.sx=.06*s;p.h=.95+.08*r;p.q=[.35*pos(s),.35*pos(-s),0,0];p.p4=.08*s},
 final_pose(p,t){const k=ss(t,0,.3);p.oL=2.35*k;p.oR=2.35*k;p.eL=p.eR=.15;p.pit=-.1;p.hx=-.2;p.lL=.35;p.kL=.5;p.lR=0;p.kR=.12;p.rol=.05*O(t,1.4);p.p4=-.6*k;p.up=dogUp*.1*k;p.q=[.8*k,.8*k,0,0]},
 fist_up(p,t){const j=pos(O(t,B*2));beat(p,t,.4);p.aR=2.9-.9*(1-j);p.eR=.1+1.1*(1-j);p.oR=.15;p.oL=.7;p.eL=1.8;p.up=.05*j;p.p4=-.4*j;p.q=[.9*j,.9*j,0,0]},
 hidden(p){down(p,.75)},defeated(p){down(p,1)},
 cape_bow(p,t,u){const k=ss(u,.08,.25)*(1-ss(u,.4,.52));bowP(p,k*.8);p.aR=mix(.3,.9,k);p.oR=mix(.3,1.1,k);p.eR=mix(.6,1.4,k);const g=ss(u,.55,.68);p.aL+=1.35*g;p.oL+=.35*g+.1*O(t,2)*g;p.eL=mix(p.eL,.25,g)},
 present_gift(p,t,u){const g=ss(u,.02,.12)*(1-ss(u,.45,.55)),c=ss(u,.55,.65);p.aL+=1.15*g;p.oL+=.5*g;p.eL=.2;p.aR=mix(.2,1.1,c);p.aL=mix(p.aL,1.1,c);p.eL=mix(p.eL,1.1+.25*O(t,.5),c);p.eR=mix(.6,1.1-.25*O(t,.5),c);p.hy=.12*O(t,4)},
 saluda_y_gira(p,t,u){const w=1-ss(u,.42,.5);p.oR=mix(.9,2.5,w);p.aR=.2;p.eR=mix(.3,.5+.45*O(t,.7),w);p.oL=mix(1,.35,w);p.eL=.4;const s=O(t,1);if(u>.45){p.lL+=.4*pos(s);p.kL+=.6*pos(s);p.lR+=.4*pos(-s);p.kR+=.6*pos(-s)}p.rol=.05*s},
 toy_march(p,t){const s=O(t,1);p.lL=.08+1*pos(s);p.kL=.1+1.1*pos(s);p.lR=.08+1*pos(-s);p.kR=.1+1.1*pos(-s);p.aL=-.75*s;p.aR=.75*s;p.eL=p.eR=.55;p.rol=-.05*s;p.hy=.25*O(t,4)},
 menacing_entry(p,t,u){down(p,.75*(1-ss(t,0,1.1)));const g=ss(t,1,1.8);p.aL=mix(p.aL,1.5,g);p.aR=mix(p.aR,1.5,g);p.oL=mix(p.oL,.8,g);p.oR=mix(p.oR,.8,g);p.eL=1+.3*O(t,1.6);p.eR=1-.3*O(t,1.6);p.rol=.09*g*O(t,1.6);p.pit+=.12*g;p.h=mix(.6,1.05,g);p.p4=-.12*g;p.q=[.25*g*O(t,1),-.25*g*O(t,1),0,0]},
 scared(p,t,u){const g=ss(t,0,.5);p.hy=(1-g)*.7*O(t,3)+g*.25*O(t,.9);p.sx=.05*g*O(t,.45);p.aL=p.aR=mix(.1,1.5,g);p.eL=p.eR=mix(.4,2,g);p.oL=p.oR=mix(.15,.25,g);p.pit=-.13*g;p.rol=.03*g*O(t,.35);p.lL=p.lR=.08+.2*g;p.kL=p.kR=.16+.4*g},
 sneak(p,t){p.h=.62;p.p4=.1;const s=O(t,1.1);p.q=[.3*s,-.3*s,-.3*s,.3*s];p.hy=.3*O(t,2.6);p.lL=p.lR=.7;p.kL=p.kR=1.3;p.pit=.35},
 fencing(p,t,u){const a=(t%2)/2,up=ss(a,0,.35)*(1-ss(a,.42,.56)),cut=ss(a,.42,.56)*(1-ss(a,.75,1)),side=Math.floor(t/2)%2?1:-1;p.aR=1.1+1.4*up-.2*cut;p.oR=.25+.5*up*side+.3*cut;p.eR=.35+.9*up-.2*cut;p.tw=.35*up-.4*cut;p.aL=-.35;p.oL=.55;p.eL=1.2;p.lL=.08+.45*cut;p.kL=.16+.5*cut;p.lR=.08-.2*cut;p.kR=.16+.1*cut;p.pit=.12*cut;},
 air_punches(p,t,u){const s=O(t,1.3),l=pos(s)**2,r=pos(-s)**2;p.aL=1+.55*l;p.aR=1+.55*r;p.eL=1.7-1.6*l;p.eR=1.7-1.6*r;p.oL=p.oR=.25;p.tw=.35*(r-l);p.lL=.3;p.kL=.5;p.lR=.1;p.kR=.4;p.p4=-.22*pos(s);p.q=[.7*l,.7*r,0,0];p.h=1.05},
 jump_back(p,t,u){const a=(t%2.4)/2.4,j=a>.5&&a<.75?Math.sin((a-.5)*4*Math.PI):0;p.up=.16*j;p.h=.95-.25*ss(a,.3,.5)*(1-ss(a,.5,.6));p.p4=-.2*j;p.q=[.4*j,.4*j,-.5*j,-.5*j]},
 on_guard(p,t){const s=ss((t%3)/3,.1,.3)*(1-ss((t%3)/3,.7,.9));p.aR=.4+1.1*s;p.eR=.9-.7*s;p.aL=.5;p.eL=1.2;p.tw=-.2*s;p.lL=.3*s+.08;p.kL=.3*s+.16},
 throw_slipper(p,t,u){const w=ss(t,.6,1.6)*(1-ss(t,2.5,2.8)),h=ss(t,2.5,2.8)*(1-ss(t,3.6,4.3)),j=0;p.lL=.08+.4*h;p.kL=.16+.3*h;p.aR=mix(p.aR,2.7,w);p.eR=mix(p.eR,1.5,w);p.tw=.45*w-.4*h;p.pit+=.2*h-.08*w;p.aR=mix(p.aR,1.4,h);p.eR=mix(p.eR,.1,h);p.oL=mix(p.oL,2.4,j);p.oR=mix(p.oR,2.4,j);p.aL=mix(p.aL,.2,j);p.aR=mix(p.aR,.2,j);p.eL=mix(p.eL,.4+.3*O(t,.5),j);p.eR=mix(p.eR,.4+.3*O(t,.5),j)},
 bow(p,t,u){const k=ss(u,.12,.32)*(1-ss(u,.62,.8));bowP(p,k);p.aR=.2+.9*k;p.eR=.4+1.3*k;p.oL=.14+.7*k},
 brazos_abiertos(p,t,u){const g=ss(u,.05,.25);p.oL=p.oR=.14+(1.2+.18*O(t,3.2))*g;p.eL=p.eR=.35;p.aL=p.aR=.25*g;p.hx=-.3*g;p.pit=-.07*g;p.rol=.05*O(t,4)*g},
 dance_fairy(p,t,u){const s=O(t,1.28),q=O(t,2.56);p.oL=1.25+.75*q;p.oR=1.25-.75*q;p.eL=.5+.3*s;p.eR=.5-.3*s;p.aL=.35;p.aR=.35;p.rol=.09*q;p.hy=.3*q;p.lL=.1+.5*pos(s);p.kL=.2+.75*pos(s);p.lR=.1+.5*pos(-s);p.kR=.2+.75*pos(-s);p.hx=-.1},
 trepak_arms(p,t,u){const f=1,s=O(t,.8),z=.5+.5*O(t,.4);p.aL=p.aR=mix(.25,1.25,f);p.oL=mix(.3,.1,f);p.oR=mix(.3,.1,f);p.eL=p.eR=mix(.5,1.75,f);const hq=t%3.2,h=ss(hq,1.45,1.8)*(1-ss(hq,2.85,3.2));p.oL=mix(p.oL,2.3,h);p.oR=mix(p.oR,2.3,h);p.eL=mix(p.eL,.3,h);p.eR=mix(p.eR,.3,h);p.aL=mix(p.aL,.1,h);p.aR=mix(p.aR,.1,h);p.lL=.1+f*(.35*z+.7*pos(s));p.kL=.2+f*(.6*z+.35*pos(s));p.lR=.1+f*(.35*z+.7*pos(-s));p.kR=.2+f*(.6*z+.35*pos(-s));p.rol=.07*O(t,1.6);p.hy=.2*O(t,2.56)},
 conduct(p,t,u){const q=1.26,s=O(t,q),c=O(t,q*2);p.aL=p.aR=1.15+.3*s;p.oL=.45+.35*c;p.oR=.45+.35*c;p.eL=p.eR=.85-.4*s;p.pit=.05*s;p.hy=.25*O(t,5)},
 baile_go2(p,t,u){const q=u<.52?1.28:.8,s=O(t,q);p.h=.9+.14*O(t,q/2);p.rol=.18*s;p.p4=.16*O(t,q*2);p.q=[.35*pos(s),.35*pos(-s),0,0]},
 knock(p,t){const j=pos(Math.sin(t*TAU*1.5))*(t<2.2?1:0);p.aR=1.35;p.oR=.18;p.eR=1.15-.55*j;p.pit=.06+.03*j;p.aL=.15;p.eL=.6;p.lL=.16;p.kL=.3;p.h=1;p.p4=-.1;p.q=[0,.55+.6*j,0,0]},
 build(p,t){const a=(t%3.2)/3.2,d=ss(a,0,.22)*(1-ss(a,.3,.52)),u=ss(a,.3,.52)*(1-ss(a,.62,.78)),e=ss(a,.6,.72)*(1-ss(a,.85,1));p.lL=p.lR=.1+.85*d;p.kL=p.kR=.2+1.45*d;p.pit=.05+.42*d+.12*e;p.aL=p.aR=.35+.25*d+2.05*u+.9*e;p.oL=p.oR=.14;p.eL=p.eR=.75-.45*d-.5*u;p.hx=.2*d-.2*u;p.h=1-.35*d+.08*u;p.p4=.12*d-.32*u;p.q=[.7*u,.7*u,0,0]},
 climb(p,t){const s=O(t,1.3),k=ss(t,0,.6);p.aL=mix(.2,2.3+.45*s,k);p.aR=mix(.2,2.3-.45*s,k);p.eL=.7-.5*s;p.eR=.7+.5*s;p.oL=p.oR=.2;p.lL=.1+.75*pos(s)*k;p.kL=.2+1.15*pos(s)*k;p.lR=.1+.75*pos(-s)*k;p.kR=.2+1.15*pos(-s)*k;p.pit=.12*k;p.hx=-.3*k;p.rol=.05*s;p.h=1.05;p.p4=-.3*k},
 sorry(p,t){const k=ss(t,0,1.2);p.hx=.5*k;p.pit=.2*k;p.aL=.1;p.eL=.35;p.aR=.1+.75*k;p.eR=.4+1.35*k;p.oR=.14-.02*k;p.lL=p.lR=.14;p.kL=p.kR=.28;p.rol=.03*O(t,3.4);p.hy=.12*O(t,4.2);p.h=1-.28*k;p.p4=.16*k},
 listen(p,t){const k=ss(t,0,.7);p.aR=.1+1.75*k;p.oR=.14+.55*k;p.eR=.4+1.75*k;p.aL=.2;p.eL=.7;p.pit=.16*k;p.tw=.22*k+.05*O(t,3);p.hy=.3*k*O(t,3.2);p.rol=.06*k;p.lL=.25*k;p.kL=.35;p.h=1;p.p4=-.12*k;p.q=[.45*k,0,0,0]},
 stomp(p,t){const s=O(t,1.15);p.rol=.1*s;p.pit=.12;p.aL=.25-.5*s;p.aR=.25+.5*s;p.oL=p.oR=.45;p.eL=p.eR=.75;p.hy=.15*O(t,2.3);p.p4=.05*s},
 horovod(p,t){const s=O(t,B*4),c=.5+.5*O(t,B*8);p.oL=1.05+.3*c;p.oR=1.05+.3*c;p.aL=p.aR=.15+.2*c;p.eL=p.eR=.35;p.hy=.45;p.rol=.05*s;p.tw=.1*s;p.h=1+.04*O(t,B*2);p.p4=-.05*s},
 final_bow(p,t,u){const k=ss(t,.2,1)*(1-ss(t,2.2,3)),g=ss(t,3.1,3.6);bowP(p,k);p.aL=p.aR=.1+.3*k;p.oL=p.oR=.14+.5*k;p.oR=mix(p.oR,2.5,g);p.eR=mix(p.eR,.4+.4*O(t,.7),g);p.h=1-.1*k;p.p4=.34*k;p.q=[.6*k,.6*k,0,0];if(g)p.q=[.9*g*(.5+.5*O(t,.7)),0,0,0]}};
const beat=(p,t,k)=>{const c=.5-.5*Math.cos(t/B*TAU);p.lL=p.lR=.1+.28*k*c;p.kL=p.kR=.2+.6*k*c};
const dogBeat=(p,t)=>{const s=O(t,B*2);p.h=.93+.13*O(t,B);p.rol=.3*O(t,B*4);p.p4=.13*s;p.q=[.55*pos(s),.55*pos(-s),0,0]};
let B=.5,dogUp=0;
const spin=(m,u,t)=>m==='dance_oops'?Math.PI*(ss(t,2.9+1.5,5.8)-ss(t,.1,1.7)):m==='jump_turn'?TAU/3*[0,1,2].reduce((s,n)=>{const v=(t-.77-n*.95)/.44;return s+.5*cl(v)+.5*ss(v)},0):m==='dance_spin'?TAU*ss(t,.1,B*4-.1):m==='dance_fairy'?TAU*(ss(u,.2,.38)+ss(u,.62,.76)):0;
const LOOK=/^(idle|proud|nervous|clap|cheer|look_around|shy_big|listen|scared|carry|sorry)$/;
const LOUD=/hidden|defeated|powered_off/,IDLE=/^(idle|look_around|offer_hand|proud|nervous|clap|cheer)$/;
const SEQ={};
function seqOf(role){if(SEQ[role])return SEQ[role];const a=[];SC.forEach((s,i)=>{let q=(s.m[role]||[[0,PL_.off(role,i)]]).map(x=>x.slice());
  s.l.forEach((l,j)=>{if(l[1]!==role&&!(l[1]===ALL&&PL_===TER))return;const e=l[0]+ldur(s,j);let c=0;while(c<q.length-1&&q[c+1][0]<=l[0]+.05)c++;const n=q[c][1];if(!IDLE.test(n))return;const nx=q[c+1]?.[0]??s.d;q.splice(c+1,0,[l[0],'talk']);if(nx>e+.5)q.splice(c+2,0,[e,n]);if(q[c][0]>=l[0]-.05)q.splice(c,1)});
  q.forEach((x,j)=>a.push([s.t+x[0],s.t+(q[j+1]?.[0]??s.d),x[1],s.b]))});return SEQ[role]=a}
function step(role,t){const a=seqOf(role);let i=a.length-1;while(i&&a[i][0]>t)i--;return[a,i]}
const moveName=(role,t)=>{const[a,i]=step(role,t);return a[i][2]};
function evalMove(q,t,role,x,dg){const p=POSE();B=q[3];dogUp=dg?1:0;const d=q[1]-q[0],lt=t-q[0];q[2]==='talk'?MV.talk(p,lt,0,role===K||role===BE?1.5:1):MV[q[2]](p,lt,cl(lt/d),x);if(!dogUp&&q[2]==='final_pose')p.up=0;return p}
function poseAt(id,t){const role=roles[id],k=slots[id],dg=dog(id);
 const[a,i]=step(role,t),x=at(k,t)[0],lt=t-a[i][0];let p=evalMove(a[i],t,role,x,dg);
 if(i&&lt<.5)p=lerpP(evalMove(a[i-1],Math.min(t,a[i-1][1]+.45),role,x,dg),p,ss(lt/.5));
 B=a[i][3];p.turn=spin(a[i][2],cl(lt/(a[i][1]-a[i][0])),lt);
 // все поворачивают голову к тому, кто говорит
 const l=lineAt(t);if(l&&l[1]!==role&&LOOK.test(a[i][2])){const s=SC[scene(t)],o=Object.keys(roles).find(q=>roles[q]===l[1]);if(o){const b=t-s.t-l[0],e=ldur(s,s.l.indexOf(l))-b,w=ss(b/.45)*ss(e/.45),A=at(k,t),Z=at(slots[o],t);let d=((Math.atan2(Z[1]-A[1],Z[0]-A[0])/D2R-A[2]+540)%360+360)%360-180;d=cl(d*D2R,-1.05,1.05);p.hy=mix(p.hy,d*.85,w);p.tw=mix(p.tw,d*.3,w*.8)}}return p}
