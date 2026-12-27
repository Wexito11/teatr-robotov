/* ---------- «Теремок»: народная сказка, реплики написаны заново ---------- */
const TR={[MY]:{bumi:10,x2:8,r1:6,booster:6,g1:5,go2:6,h2:1,t800:1},[LY]:{g1:10,r1:9,booster:9,x2:7,bumi:4,go2:3,h2:3,t800:1},
 [BE]:{t800:10,h2:9,g1:4,x2:4,booster:3,r1:3,bumi:1},[ZA]:{x2:9,g1:8,booster:8,r1:8,bumi:7,h2:3,t800:1},
 [LI]:{go2:9,r1:6,g1:5,x2:5,booster:4,bumi:4,h2:3,t800:1},[VO]:{go2:10,h2:5,g1:5,t800:4,x2:3,r1:3,booster:3,bumi:2}};
const GUEST=[MY,LY,ZA,LI,VO];
// Гуманоидов от 2 до 6, собак до 3. Ролей шесть; собаки, которым роли не хватило, играют Щенят
function castTer(cast){const all=[...GUEST,BE],core=[MY,LY,BE].reduce((m,r)=>m|1<<all.indexOf(r),0),bits=m=>{let c=0;for(;m;m>>=1)c+=m&1;return c},need=Math.min(cast.length,6);
 if(cast.filter(c=>!dog(c)).length<2)return null;let best=new Map([[0,[0,[]]]]);
 for(const c of cast){const nw=new Map();for(const[m,[s,a]]of best){
   all.forEach((r,i)=>{const v=TR[r][BOT[c][1]];if(!v||m>>i&1)return;const k=m|1<<i,q=s+v*(core>>i&1?3:1);if(!nw.has(k)||q>nw.get(k)[0])nw.set(k,[q,[...a,r]])});
   if(dog(c)&&a.length-bits(m)<cast.length-need&&(!nw.has(m)||s>nw.get(m)[0]))nw.set(m,[s,[...a,PU]])}best=nw}
 let b=null;for(const[m,v]of best)if((m&core)===core&&bits(m)===need&&(!b||v[0]>b[0]))b=v;return b&&Object.fromEntries(cast.map((c,i)=>[c,b[1][i]]))}
const say=x=>1+x.length*.075;
// кулисы: по одной прямой шторе с каждой стороны. WX — внутренний край, WY — на какой глубине висит.
// За шторой и в проходе роботы прижимают руки, поэтому могут стоять теснее
// Когда будут размеры зала, достаточно поменять WX: места за шторами и проходы сдвинутся вместе с ней
const WX=3.6,WY=4.4,KX=WX-2.9,wing=(x,y)=>Math.abs(x)>2+KX&&y>WY;
const angd=(a,b)=>((b-a+540)%360+360)%360-180;
function makeTer(roles){
 const here=new Set(Object.values(roles)),G=GUEST.filter(r=>here.has(r)),n=G.length,X={2:[-2.7,-.7],3:[-3.2,-1.3,.6],4:[-3.85,-2,-.15,1.7],5:[-4.14,-2.64,-.8,.97,2.8]}[n],Y=1.9,six=n===5;
 const BF=six?[3.88,3.78]:[3.65,3.1],who=[...G,BE],SCN=[],START={},PATH={},cur={};
 // проказник (Волчок, без него Лисичка) приходит последним, а до этого бегает за спинами
 const tk=n>2&&[LI,VO].includes(G[n-1])?G[n-1]:null,SL=(s,k)=>[[s*(3.83+KX),5.1],[s*(5.26+KX),5.1],[s*(4.55+KX),6.33]][k],gate=s=>[s*(2.3+KX),4.95],pk=s=>[s*(3+KX),5.02];
 const outw=(s,k)=>[...(k===2?[[s*(3.4+KX),5.75]]:k===1?[[s*(3.9+KX),5.1]]:[]),gate(s)],inw=(s,k)=>[gate(s),...(k===2?[[s*(3.4+KX),5.75]]:k===1?[[s*(3.9+KX),5.1]]:[]),SL(s,k)],OR=[0,2,1];
 const sd={[MY]:-1,[BE]:1};G.forEach((r,i)=>{if(i)sd[r]=r===tk?-1:i%2?1:-1});
 const put0=(r,k)=>{const p=SL(sd[r],k);START[r]=[...p,-90];cur[r]=[...p,-90];PATH[r]=[]};put0(MY,0);put0(BE,2);G.forEach((r,i)=>{if(i)put0(r,r===tk?2:i<2?0:1)});
 const ID={[MY]:'idle',[LY]:'proud',[ZA]:'nervous',[LI]:'proud',[VO]:'idle',[BE]:'idle'},WK={[MY]:'walk_tiny',[LY]:'walk_proud',[ZA]:'walk_nervous',[LI]:'walk_proud',[VO]:'trot',[BE]:'stomp'},V={[MY]:1.1,[LY]:.95,[ZA]:1.15,[LI]:1.05,[VO]:1.4,[BE]:.65};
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
 const DAY={amb:[.3,.3,.28],key:[.82,.78,.68],sp:[.95,.9,.78],scr:[.55,.75,.6]},EVE={amb:[.3,.22,.2],key:[1,.75,.55],sp:[1.15,.85,.6],scr:[.85,.5,.35]},DARK={amb:[.11,.12,.18],key:[.32,.36,.55],sp:[.8,.85,1.1],scr:[.2,.24,.4]},BLUE={amb:[.17,.18,.27],key:[.45,.5,.8],sp:[1,.95,.95],scr:[.25,.32,.6]};
 const peek=s=>s<0?'peek_left':'peek_right',hush={face:-90,v:.9,mv:'sneak'};
 // 1. пустой домик: Мышка выглядывает, прячется, выглядывает снова и выходит
 scene({n:'Пустой домик',art:'house',lit:0,...DAY},({go,turn,act,ln,s})=>{
  ln(.6,TX,'Посреди поля стоял теремок. Дверь открыта, а внутри — никого!');
  let t=go(MY,1.4,[pk(-1)],{...hush,then:'peek_left'});t=go(MY,t+1,[[-3.8-KX,5.1]],{face:-90,v:1.3,mv:'flee'});t=go(MY,t+.7,[pk(-1)],{...hush,then:'peek_left'});
  t=go(MY,t+.9,[gate(-1),[-1.2,3.2],[.2,2],[1.5,1.5]],{v:1.2});ln(t-.3,MY,'Привет, ребята!');t=go(MY,t+.1,[[-1.2,1.45]],{face:-90,v:.75,mv:'wave_kids'});
  t=turn(MY,t+.1,90);act(MY,t,'knock');t=ln(t+1.8,MY,'Терем-теремок! Кто в тереме живёт?');act(MY,t,'listen');t=turn(MY,t+1.6,-90);act(MY,t,'idle');
  t=ln(t+.3,MY,'Тишина… Значит, буду жить я!');s.open=t;act(MY,t,'joy_jump');t=go(MY,t+1.6,[[X[0]+.5,2],[X[0],Y]]);s.d=t+.5});
 // 2. гости: заходят с разных сторон, а проказник бегает за спинами, пока они говорят
 let ts=-1; // за какой шторой сейчас проказник
 for(let i=1;i<n;i++){const r=G[i],s0=sd[r],me=[X[i],Y],old=G.slice(0,i),big=x=>[X[i],x];
  if(r!==tk)scene({n:r,art:'house',lit:i,...DAY},({go,turn,act,ln,s})=>{let t;
   if(r===ZA){t=go(r,.3,[pk(s0)],{...hush,v:1.1,then:peek(s0)});t=go(r,t+.8,[gate(s0),[-1.5,4.2],[-.6,4.6],[me[0]+.5,3.75],big(3.6)],{v:1.35})}
   else{t=go(r,.3,[gate(s0),[s0*1.3,3.9]],{then:'pose_star'});t=go(r,t+1.1,[big(3.35)],{then:'pose_star'})+.6}
   old.forEach((q,j)=>turn(q,1+.2*j,s0>0?35:X[j]>-2?140:80));old.forEach((q,j)=>turn(q,t-.6+.1*j,Math.atan2(3.4-Y,me[0]-X[j])/D2R*.55));
   const cross=b=>{if(!tk)return b;const x=-ts,e=go(tk,b,[...(cur[tk][1]>6?[[ts*(3.3+KX),5.75]]:[]),[ts*2,5.45],[0,5.6],[x*2,5.45],SL(x,0)],{v:1.6,mv:'sneak',then:'idle'});ts=x;return e};let c,e;
   if(r===LY){turn(r,t-.2,-150);act(r,t,'knock');c=ln(t+1.4,LY,'Тук-тук! Кто в тереме живёт?')+.2;turn(LY,c-.4,-110);c=ln(c,MY,'Я, Мышка-норушка! А ты кто?')+.4;act(LY,c,'pose_star');e=cross(c+.3);c=ln(c,LY,'Лягушка-квакушка, самая красивая на болоте!')+.4;
    if(tk){turn(MY,Math.max(c,e)-.5,65);c=ln(Math.max(c,e-.2),MY,'Кто там?..')+.7;turn(MY,c,-60);c=ln(c+.2,MY,'Никого. Заходи!')}else c=ln(c,MY,'Заходи! Вдвоём веселее.')}
   if(r===ZA){e=cross(t+.5);c=ln(t+.2,ZA,'А меня пустите? Я Зайчик-побегайчик!')+.3;if(tk){turn(ZA,Math.max(c,e)-.5,100);c=ln(Math.max(c,e-.2),ZA,'Ой! За нами кто-то есть!')+.3;old.forEach((q,j)=>turn(q,c-1.4+.1*j,75));c=ln(c+.2,LY,'Показалось. Заходи!');old.forEach((q,j)=>turn(q,c-1.4+.1*j,-90))}else c=ln(c,LY,'Заходи! Втроём ещё веселее.')}
   if(r===LI){e=cross(t+.5);c=ln(t+.2,LI,'А я Лисичка-сестричка, хвост пушистый!')+.3;if(tk){turn(LI,Math.max(c,e)-.5,100);c=ln(Math.max(c,e-.2),LI,'Кто-то ходит за спиной…')+.4;c=ln(c,MY,'Опять? Заходи скорее!')}else c=ln(c,MY,'Заходи, Лисичка! Место есть.')}
   s.open=c-1;t=go(r,c-.2,[me],{then:'joy_jump'});old.forEach((q,j)=>{turn(q,c-.1+.15*j,-90);act(q,c+.2,'clap')});s.d=t+1.4});
  else scene({n:r,art:'house',lit:i,...DAY},({go,turn,act,ln,s})=>{ // проказник: ждут с одной стороны, а он с другой
   old.forEach((q,j)=>turn(q,.2+.12*j,ts>0?160:20));let t=ln(.7,MY,'Кто там бегает? Выходи!');old.forEach((q,j)=>act(q,.8+.1*j,'look_around'));
   t=go(r,t-.6,[gate(ts),...(ts>0?[[me[0]-.3,4]]:[[-1.5,4.2],[me[0]-.6,4.1]]),big(3.65)],{v:1.3,mv:'sneak',then:r===VO?'chest_beat':'pose_star'});t+=.4;
   let c=ln(t,r,r===VO?'А я здесь! Р-р-р!':'А я уже здесь!');old.forEach((q,j)=>{turn(q,t+.35+.05*j,X[j]<-1.5?45:80,320);act(q,t+.4,'scared');act(q,c+1.2,ID[q])});
   c=ln(c+.8,r,r===VO?'Ой, здравствуйте! Кусаться не умею, умею танцевать!':'Лисичка-сестричка. Хвост пушистый, моторы тихие!')+.3;act(MY,c,'scold');c=ln(c,MY,r===VO?'Напугал! Заходи, танцор!':'Напугала! Ладно, заходи.');
   s.open=c-1;t=go(r,c-.3,[me],{then:'joy_jump'});old.forEach((q,j)=>{turn(q,c-.1+.1*j,-90);act(q,c+.2,'clap')});s.d=t+1.4})}
 // 3. новоселье: танец, обмен местами, выход к залу и ошибка в повороте
 const bad=here.has(ZA)?ZA:LY;
 scene({n:'Новоселье',art:'party',lit:n,dance:2.4,duo:[MY,LY],...EVE},({go,turn,act,ln,pa,s})=>{ln(.3,MY,'Новоселье! Танцуем!');const D=2.4,S0=D+7,SW=5;
  G.forEach(r=>{act(r,D,'dance_step');act(r,D+4,'dance_robot');act(r,S0,'dance_wave')});
  // пары обходят друг друга по кругу
  for(let i=0;i+1<n;i+=2)for(const[r,o]of[[G[i],G[i+1]],[G[i+1],G[i]]]){const A=cur[r],B=cur[o],mx=(A[0]+B[0])/2,R=(A[0]-B[0])/2;for(let k=0;k<=36;k++){const x=k/36,u=mix(x,ss(x),.6),e=.4*Math.sin(Math.PI*x)**2;pa[r].push([S0+SW*x,mx+R*Math.cos(u*TAU),Y+e+R*Math.sin(u*TAU),-90,1])}}
  let t=S0+SW;G.forEach(r=>go(r,t,[[cur[r][0],1.15]],{face:-90,v:.6,mv:'cheer',then:null}));t+=1.8;G.forEach(r=>act(r,t,r===bad?'dance_oops':'dance_spin'));s.oops=t+2;
  let c=ln(t+2.4,MY,bad===ZA?'Зайчик! В другую сторону!':'Лягушка! В другую сторону!');act(MY,t+2.2,'scold');G.forEach(r=>{if(r!==MY&&r!==bad)act(r,t+2.3,'laugh')});t=Math.max(c,t+5.9);s.again=t;
  G.forEach(r=>act(r,t,'jump_turn'));t+=4;G.forEach(r=>go(r,t,[[cur[r][0],Y]],{face:-90,v:.7,mv:'dance_wave',then:'dance_wave'}));s.d=t+1.5});
 // 4. Медведь: музыка обрывается, шаги, тень, он выглядывает дважды
 const LFT=G.filter((_,i)=>i<(six?3:n===4?2:n-1)),RGT=G.filter(r=>!LFT.includes(r)),HID={};
 scene({n:'Медведь',art:'bear',lit:n,steps:[1.3,2.3,3.3],...DARK},({go,turn,act,ln,s})=>{
  G.forEach((r,i)=>{act(r,0,'freeze');turn(r,1.6+.12*i,20);act(r,2.3,'nervous')});
  let b=go(BE,1.4,[[3.7+KX,5.5],pk(1)],{v:.75,face:-90,mv:'stomp',then:'peek_right'});ln(4,MY,'Кто там?..');b=Math.max(b,5.2);G.forEach((r,i)=>act(r,b+.3+.1*i,'scared'));let t=go(BE,b+1.5,[[4+KX,5.2]],{face:-90,v:1.1,mv:'flee'});
  t=ln(t,LY,'Там… кто-то большой!')+.2;G.forEach((r,i)=>{turn(r,t+.1*i,-90);act(r,t+.2,ID[r])});t=ln(t+.4,MY,'Ребята, вы его видели? Где он?');b=go(BE,t-1.4,[pk(1)],{...hush,then:'peek_right'});s.hold=[b+.2,'Дети кричат: «Сзади!»'];
  t=go(BE,b+2.8,[[4+KX,5.2]],{face:-90,v:1.1,mv:'flee'});G.forEach((r,i)=>{turn(r,t-.6+.08*i,40);act(r,t-.5,'look_around')});
  t=go(BE,t+.7,[[2.9+KX,5.1],[2.25+KX,4.6],[2.3+KX*.25,4.1]],{end:-150,v:.65,then:'shy_big'});G.forEach((r,i)=>{act(r,t-2.4+.1*i,'scared');act(r,t+.4,ID[r])});
  t=ln(t+.2,BE,'Это я, Медведь. Можно мне к вам жить?')+.4;t=ln(t,MY,'Мишка, ты большой! Домик не выдержит!')+.3;t=ln(t,BE,'Я осторожно… одной лапкой…');
  const u=t;t=go(BE,t-.4,[[1.4,4.95],[-.12,5.75]],{end:90,v:.8,then:'climb'});s.up=u+1.5;G.forEach((r,i)=>{turn(r,t-1.4+.1*i,X[i]<-1.5?60:X[i]>1.5?120:90);act(r,t-.8,'scared')});const c=t+2.6;s.crack=c;act(BE,c+.1,'scared');
  // бегут за шторы: ближний к проходу первым и на дальнее место
  const run=(L,sg)=>{const ks=L.length>2?[1,2,0]:L.length>1?[1,0]:[0];L.forEach((r,k)=>{const q=ks[k];HID[r]=q;sd[r]=sg;act(r,c+.1,'freeze');const x=cur[r][0];go(r,c+.4+(six?1.55:1.3)*k+(r===tk?.8:0),[...(r===tk&&k===L.length-1?[[x-.8,2.3],[x-.1,3]]:[[mix(x,sg*2.2,.15),3.2],[mix(x,sg*2.3,.62),3.72]]),...inw(sg,q)],{v:1.6,mv:'flee',then:'nervous'})})};run([...LFT].reverse(),-1);run(RGT,1);
  t=c+4.8;turn(BE,t-1.2,-90,90);t=go(BE,t,[[.4,4.4],[.6,3.6]],{v:.5,mv:'alone',then:null});s.alone=t-1.5;t=ln(Math.max(t,c+6.2)+2.6,BE,'Я не хотел…');s.d=t+1.6});
 // 5. вопрос залу: Мышка выходит, остальные выглядывают и возвращаются по одному
 scene({n:'Вопрос залу',art:'ruin',...BLUE},({go,turn,act,ln,s})=>{act(BE,0,'alone');G.forEach(r=>act(r,0,'nervous'));
  let t=go(MY,.3,[pk(-1)],{...hush,then:'peek_left'});t=go(MY,t+1.2,[gate(-1),[-2.2,3.2],[-1.6,2],[-1.4,1.15]],{v:.95});
  const a=ln(t+.1,MY,'Ребята, что надо сказать, если что-то сломал?')+.2;s.ask=[a,a+6];act(MY,a,'listen');const p1=RGT.find(r=>HID[r]===0);if(p1)go(p1,a-2,[pk(1)],{...hush,then:'peek_right'});
  t=a+6.2;act(MY,t,'idle');act(BE,t-.2,'sorry');t=ln(t,BE,'Простите меня! Давайте я помогу построить новый!')+.3;turn(MY,t-.5,60);const q=t;t=ln(t,MY,'Сердиться — дома не построить. Чиним вместе!');s.heart=q+1.5;
  const bb=go(BE,q+1.4,[[.3,4.6],[0,5.6]],{v:.85});act(MY,t-.1,'clap');go(MY,t+.1,[[X[0]+.5,1.4],[X[0],Y]]);
  const A=LFT.filter(r=>r!==MY).sort((p,q)=>OR.indexOf(HID[p])-OR.indexOf(HID[q])),B=[...RGT].sort((p,q)=>OR.indexOf(HID[p])-OR.indexOf(HID[q]));let e=t+1.5,x=t-.6;
  A.forEach(r=>{e=Math.max(e,go(r,x,[...outw(-1,HID[r]),[mix(-2.3,X[G.indexOf(r)],.75),3.5],[X[G.indexOf(r)],Y]],{v:1.25,then:'cheer'}));x+=1.7});x=Math.max(bb-1.2,t+.5);
  B.forEach(r=>{const X1=X[G.indexOf(r)];e=Math.max(e,go(r,x,[...outw(1,HID[r]),[Math.max(1.4,mix(2.3,X1,.45)),3.8],[mix(2.3,X1,.9),2.9],[X1,Y]],{v:1.25,then:'cheer'}));x+=1.7});s.d=e+1});
 // 6. строим: ходят за шторы за брёвнами, на счёт дом растёт; крышу приносит Медведь
 scene({n:'Строим вместе',art:'build',cnt:[],...DAY},({go,turn,act,ln,s})=>{ln(.2,LY,'Считаем с нами!');let t=.8;const z=n-1,P=[[0,z],n>3?[1,z-1]:n>2?[1]:[0,z]];
  const trip=(r,b,sg)=>{const x=cur[r][0],y=cur[r][1],up=r===BE?[]:sg<0?[[mix(x,-2.3,.15),3],[mix(x,-2.3,.55),3.8]]:[[mix(x,2.3,.2),3.1],[mix(x,2.3,.75),3.9]],v=r===BE?1:1.45,e=go(r,b,[...up,...inw(sg,0)],{v,then:'carry'});return go(r,e-.1,r===BE?[gate(1),[2.45+KX,4.3],BF]:[gate(sg),...[...up].reverse(),[x,y]],{v:r===BE?.95:1.3,mv:'carry',then:'carry'})};
  for(let k=0;k<3;k++){const T=k>1?[[BE,1]]:P[k].map((i,j)=>[G[i],j||(n===2&&i)?1:-1]),e=Math.max(...T.map(([r,sg],j)=>trip(r,t+.5*j,sg))),c=e+.5;who.forEach(r=>{if(!T.some(q=>q[0]===r))act(r,t,k%2?'clap':'cheer');act(r,c-1.3,'build')});s.cnt.push(c);ln(c-.2,ALL,['Раз!','Два!','Три!'][k]);t=c+1.2;who.forEach(r=>act(r,t,ID[r]))}
  s.roof=t;t=ln(t+.3,BE,'Теперь места хватит всем!');who.forEach(r=>act(r,t,'super_jump'));s.d=t+2.5});
 // 7. хоровод: в одну сторону, в другую, круг раскрывается и сжимается; потом поклоны по одному
 scene({n:'Хоровод',art:'happy',lit:n+1,cf:1,sn:.55,duo:[MY,BE],...DAY,amb:[.34,.32,.33],key:[1.1,1,.9]},({go,turn,act,ln,pa,s})=>{
  const N1=n+1,R0=six?2.17:2,C=[0,3.5],a0=i=>270+(i-n/2)*360/N1,pt=(i,u,R)=>{const a=(a0(i)+u)*D2R;return[C[0]+R*Math.cos(a),C[1]+R*Math.sin(a)]},T0=6.8;
  who.forEach((r,i)=>{const p=pt(i,0,R0),h=cur[r],face=a0(i)+90,f=face-(face>90?360:0),mid=r===BE?(six?[3.3,5.3]:[2.9,4.9]):six&&i!==2&&i!==3?[[-3.95,4.3],[-2.8,2.8],,,[2.85,2.95]][i]:i===0?[Math.min(-3,p[0]-.8),mix(h[1],p[1],.62)]:[mix(h[0],p[0],.5),mix(h[1],p[1],.4)],q=r===BE||!i?0:six&&i===4?2.6:.8;
   act(r,0,'cheer');act(r,.4+q,WK[r]);pa[r].push([.3+q,...h],[3.5+q*.9,...mid,f],[6.4+q*.4,...p,f]);act(r,6.4,'horovod');cur[r]=[...p,f]});
  const HA=6.2,PZ=1,T1=T0+HA*2+PZ,ROT=six?200:215;s.ring=[T0,T1];
  who.forEach((r,i)=>{for(let x=0;x<=T1-T0+.001;x+=.12){const d=x<HA+PZ/2?1:-1,v=d>0?cl(x/HA):cl((x-HA-PZ)/HA),w=ss((x-HA)/PZ),u=(d>0?ss(v)*.5+v*.5:1-(ss(v)*.5+v*.5))*ROT,R=R0+(six?.22:.45)*Math.sin(Math.PI*v)**2,p=pt(i,u,R);pa[r].push([T0+x,...p,a0(i)+u+90+180*w,1])}const e=pa[r][pa[r].length-1];cur[r]=[e[1],e[2],e[3]]});
  let t=T1;who.forEach(r=>{turn(r,t+.05,-90);act(r,t,'idle')});t=ln(t+.9,ALL,'Большой — не обижай. Сломал — исправляй. А вместе — веселее!')+.2;
  // уходят за шторы и выходят на поклон по одному
  s.out=t;const Q=who.map(r=>[r,...cur[r]]),L=Q.filter(q=>q[1]<-.05).sort((p,q)=>q[2]-p[2]).map(q=>q[0]),R1=Q.filter(q=>q[1]>=-.05).sort((p,q)=>q[2]-p[2]).map(q=>q[0]);let e=t;
  const off=(W,sg)=>{const ks=W.length>2?[1,2,0]:W.length>1?[1,0]:[0];W.forEach((r,k)=>{HID[r]=ks[k];sd[r]=sg;const c=cur[r];e=Math.max(e,go(r,s.out+1.35*k+(k&&W[0]===BE?.9:0),r===BE?[[1.9,5.8],[2.9+KX,5.65],...(ks[k]===1?[[3.9+KX,5.15]]:[]),SL(1,ks[k])]:[...(c[1]<3?[[sg*Math.max(1.9,Math.abs(c[0])),3.3]]:[]),...inw(sg,ks[k])],{v:1.35,mv:'wave_kids'}))})};off(L,-1);off(R1,1);
  s.bow=e;const by=(p,q)=>OR.indexOf(HID[p])-OR.indexOf(HID[q]),gl=L.filter(r=>r!==BE).sort(by),gr=R1.filter(r=>r!==BE).sort(by),F={};[...[...gl].reverse(),...gr].forEach((r,i)=>F[r]=[X[i],Y]);F[BE]=BF;
  const seq=[];for(let k=0;k<3;k++)for(const W of[gl,gr])if(W[k]&&W[k]!==tk)seq.push(W[k]);if(tk)seq.push(tk);seq.push(BE);t=e;s.seq=seq;
  // порядок за шторой важнее порядка выхода: проказник пропускает тех, кто стоит ближе
  seq.forEach((r,k)=>{const sg=sd[r],p=F[r];if(r===tk){const a=go(r,t,[...outw(sg,HID[r]),[sg*.9,4.95],[0,5]],{v:1.5,mv:'sneak',then:'final_bow'});s.joke=a;turn(MY,a+.8,45);act(MY,a+1,'scold');e=go(r,a+2.6,[[mix(0,p[0],.5),4],[p[0],3.3],p],{v:1.5,then:'final_bow'});turn(MY,a+3.4,-90);act(MY,a+3.5,'idle');t=a+3.2}
   else{e=Math.max(e,go(r,t,[...outw(sg,HID[r]),...(r===BE?[[2.45+KX,4.3]]:[[mix(sg*2.2,p[0],.75),3.6]]),p],{v:r===BE?1:1.35,then:'final_bow'}));t+=1.5}});
  t=Math.max(e,t)+2.6;who.forEach(r=>act(r,t,'super_jump'));t+=2.4;who.forEach(r=>act(r,t,'final_pose'));s.cred=s.bow;s.fin=t;s.d=t+3.6});
 return{SC:SCN,START,PATH,spec(){}}
}
const TER={id:'ter',name:'Теремок',cast:castTer,make:makeTer,off:()=>'idle',
 pre:[['Два G1 и Go2',['g1_1','g1_2','go2_1']],['Трое: Bumi, G1, T800',['g1_1','t800','bumi']],['4 гуманоида и собака',['g1_1','x2_1','t800','bumi','go2_1']],['Шестеро',['g1_1','x2_1','r1','t800','bumi','go2_1']]],
 need:'Нужны хотя бы 2 гуманоида: на роли Лягушки и Медведя.',time:'«Теремок» идёт 5–6 минут. В зале будет длиннее: дети кричат «Сзади!», отвечают на вопрос и считают вслух.'};

/* ---------- загрузка спектакля ---------- */
let PL_=TER,SC,START,PATH,TRK,END,SPEC,roles={};
const assign=c=>PL_.cast(c);
function stageUp(){const x=PL_.make(roles);({SC,START,PATH}=x);SPEC=x.spec||PL_.spec;let acc=0;for(const s of SC){s.t=acc;acc+=s.d}END=acc;TRK={};for(const k in SEQ)delete SEQ[k];for(const k in GAIT)delete GAIT[k];
 for(const k in PATH){const a=[[0,...START[k]]];PATH[k].forEach((ks,i)=>{const l=a[a.length-1];a.push([SC[i].t,l[1],l[2],l[3]]);for(const q of ks)a.push([SC[i].t+q[0],...q.slice(1)])});
  const l=a[a.length-1];a.push([END,l[1],l[2],l[3]]);TRK[k]=a}}
function at(k,t){const z=SPEC(k,t);if(z)return z;
 const a=TRK[k];let i=1,j=a.length-1;while(i<j){const c=i+j>>1;if(a[c][0]<t)i=c+1;else j=c}const p=a[i-1],q=a[i],u=q[0]>p[0]?cl((t-p[0])/(q[0]-p[0])):1,w=q[4]?u:ss(u);let d=((q[3]-p[3]+540)%360+360)%360-180;return[mix(p[1],q[1],w),mix(p[2],q[2],w),p[3]+d*w]}
const has=x=>x===TX||x===ALL||Object.values(roles).includes(x);
const heard=(s,l)=>PL_===TER||l[1]!==R||has(R);
const lineAt=t=>{const s=SC[scene(t)],lt=t-s.t;for(let i=s.l.length-1;i>=0;i--){const l=s.l[i];if(lt>=l[0])return lt<l[0]+ldur(s,i)&&heard(s,l)?l:null}return null};
const ldur=(s,i)=>Math.min(1+s.l[i][2].length*.075,(s.l[i+1]?.[0]??s.d)-s.l[i][0]-.1);
const scene=t=>{let i=SC.length-1;while(i&&SC[i].t>t)i--;return i};
