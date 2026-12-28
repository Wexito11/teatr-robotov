/* ---------- «Щелкунчик»: сценарий по сказке Гофмана ---------- */
// замкнутая дорожка: s = 0 посередине переднего края, дальше вправо, по дуге назад и влево
const TW=2.1,TQ=1.25,TV=2.9,TRL=4*TW+TAU*TQ;
const track=s=>{s=(s%TRL+TRL)%TRL;const q=Math.PI*TQ;if(s<TW)return[s,TV-TQ,0];s-=TW;if(s<q){const a=s/TQ;return[TW+TQ*Math.sin(a),TV-TQ*Math.cos(a),a/D2R]}s-=q;if(s<2*TW)return[TW-s,TV+TQ,180];s-=2*TW;if(s<q){const a=s/TQ;return[-TW-TQ*Math.sin(a),TV+TQ*Math.cos(a),180+a/D2R]}return[s-q-TW,TV-TQ,0]};
function makeNut(roles){
 const here=Object.values(roles),is=r=>here.includes(r),Sx=SS.filter(is),Rx=RR.filter(is),dr=is(D),who=[N,M,K,...(dr?[D]:[]),...Sx,...Rx],VO1=dr?D:TX;
 const all=v=>Object.fromEntries(who.map(r=>[r,v(r)])),ID=all(r=>({[N]:'idle',[M]:'idle',[K]:'idle',[D]:'proud'})[r]||(isS(r)?'on_guard':'idle')),WK=all(r=>({[N]:'toy_march',[M]:'walk_tiny',[K]:'stomp',[D]:'walk_proud'})[r]||(isS(r)?'toy_march':'trot')),V=all(r=>({[M]:1.15,[K]:.9,[D]:.9})[r]||(isR(r)?1.4:1));
 const{SCN,START,PATH,cur,put0,scene}=hod(who,ID,WK,V),hush=hush_,BK=[0,5.95];
 // игрушки стоят на дорожке; ph — место каждой на ней
 const toys=[Sx[0],M,N,Sx[1],Sx[2]].filter(Boolean),n0=toys.length,ph={},sp0=n0<3?3.12:TRL/n0;toys.forEach((r,i)=>{ph[r]=(i-(n0-1)/2)*sp0;put0(r,track(ph[r]).slice(0,2),r===N?90:-90)});
 put0(K,SL(1,0));if(dr)put0(D,SL(-1,2));Rx.forEach((r,i)=>put0(r,SL(-1,i)));
 // все вместе едут по дорожке: dist > 0 — вправо
 const ring=({turn,act,pa},t0,L,dist,{v=1,mv,then}={})=>{const Z=Math.abs(dist),a=1.4,ta=Math.min(v/a,Math.sqrt(Z/a)),T=Z/(a*ta)+ta,k=Math.ceil(T/.12);
  for(const r of L){const c=cur[r],s0=ph[r];let h=c[2];pa[r].push([t0,...c]);act(r,t0,mv||WK[r]);for(let j=1;j<=k;j++){const x=T*j/k,s=x<ta?a*x*x/2:x>T-ta?Z-a*(T-x)**2/2:a*ta*(x-ta/2),p=track(s0+Math.sign(dist)*s);h+=cl(angd(h,p[2]+(dist<0?180:0)),-30,30);pa[r].push([t0+x,p[0],p[1],h,1])}
   ph[r]=s0+dist;const p=track(ph[r]);cur[r]=[p[0],p[1],h];turn(r,t0+T,-90,260);if(then!==null)act(r,t0+T-.1,then||ID[r])}
  return t0+T+.5};
 // круг из точек вокруг центра: f(u) даёт угол в градусах
 const swing=({pa},r,t0,T,C,R,f,face)=>{const k=Math.ceil(T/.12);for(let j=0;j<=k;j++){const u=j/k,a=f(u)*D2R,p=[C[0]+R*Math.cos(a),C[1]+R*Math.sin(a)];pa[r].push([t0+T*u,...p,face(f(u),u),1]);if(j===k)cur[r]=[...p,face(f(u),u)]}};
  const NIGHT={amb:[.12,.15,.3],key:[.35,.45,.85],sp:[.75,.85,1.25],scr:[.18,.3,.75]},HALL={amb:[.32,.21,.15],key:[1.15,.85,.6],sp:[1.1,.85,.55],scr:[.8,.38,.2]},MID={amb:[.1,.16,.15],key:[.27,.5,.42],sp:[.65,1.2,.85],scr:[.1,.5,.32]},WAR={amb:[.23,.08,.09],key:[1,.4,.34],sp:[1.25,.65,.5],scr:[.95,.16,.12]},SNOW={amb:[.27,.33,.44],key:[.8,.92,1.1],sp:[.85,.95,1.15],scr:[.5,.7,1]},SWEET={amb:[.33,.23,.28],key:[1.1,.85,.84],sp:[1.2,.88,.74],scr:[1,.5,.68]};
 // 1. лавка игрушек: просыпаются по одной, каждая со своим звуком. Щелкунчик включается спиной к залу
 scene({n:'Пролог',k:'prolog',sn:.35,wake:[],num:[],...NIGHT},(c)=>{const{go,turn,act,ln,s}=c;toys.forEach(r=>act(r,0,'powered_off'));Rx.concat(K).forEach(r=>act(r,0,'idle'));
  let t=.8;
  if(dr){t=go(D,.4,[[-4.2,6.25],[-3,5.98],[-2,5.9],BK],{then:'cape_bow'});t=ln(t-.6,D,'Добрый вечер! Я мастер Дроссельмейер.')+.4;t=ln(t,D,'Мои игрушки спят. Разбудим их? Считайте со мной!')}
  else{t=ln(.8,TX,'Добрый вечер! Это лавка мастера Дроссельмейера.')+.4;t=ln(t,TX,'Его игрушки спят. Разбудим их? Считайте со мной!')}
  const Q=[...Sx,M,N],T0=t+.4;['Раз!','Два!','Три!'].forEach((x,i)=>{s.num.push([T0+i*1.3,x]);ln(T0+i*1.3,ALL,x)});if(dr)act(D,T0-.5,'magic');t=T0+3.9;
  Q.forEach((r,i)=>{const a=t+i*(Q.length>4?1.9:2.3);s.wake.push([a,r]);act(r,a,'wake_up');act(r,a+4.2,isS(r)?'on_guard':r===M?'wave_kids':'idle')});
  t+=(Q.length-1)*(Q.length>4?1.9:2.3)+3;turn(M,t-.4,0);t=ln(t,M,'Щелкунчик, зрители с другой стороны!');act(M,t-.3,'laugh');t=turn(N,t-.6,-90,150);turn(M,t,-90);act(N,t,'wave_kids');act(M,t+.6,'wave_kids');t=ln(t+.1,N,'Ой! Здравствуйте, ребята!');s.d=t+.9});
 // 2. праздник: марш в две стороны, Маша повторяет, потом все танцуют и меняются местами
 scene({n:'День рождения',k:'party',duo:[M,N],march:[],...HALL},c=>{const{act,ln,s}=c,st=n0<3?TRL/2:TRL/n0;if(dr)act(D,0,'present_gift');
  let t=ln(.5,VO1,dr?'Маша, с днём рождения! Щелкунчик — твой подарок.':'У Маши день рождения! Щелкунчик — её подарок.');act(N,t-.6,'bow');t=ln(t+.5,M,'Какой смешной! А маршировать умеешь?');if(dr)act(D,t,'conduct');
  t=ln(t+.2,N,'Ещё бы! Рота, шагом марш!')+.1;const a=t;t=ring(c,t,toys,TRL/2,{v:1,mv:'toy_march',then:'toy_march'});ln(a+3,N,'Раз-два! Раз-два!');ln(t-.3,N,'Кругом!');const b=t+.5;t=ring(c,b,toys,-TRL/2,{v:1,mv:'toy_march'});ln(b+3.2,M,'Раз-два! Я тоже солдат!');s.march=[a,b-.8,b,t-.4];
  if(dr)act(D,t,'clap');t=ln(t+.2,M,'А танцевать умеешь?')+.1;t=ln(t,N,'Я же робот. Конечно, умею!')+.1;s.dance=t;if(dr)act(D,t,'conduct');toys.forEach(r=>{act(r,t,'dance_step');act(r,t+4,'dance_robot')});t=ring(c,t+8,toys,st,{v:1.05,mv:'dance_wave',then:null});toys.forEach(r=>act(r,t-.4,'dance_spin'));t=ring(c,t+3.6,toys,-st,{v:1.05,mv:'dance_wave',then:null});
  s.dend=t;toys.forEach(r=>act(r,t-.3,r===M?'star_jump':r===N?'super_jump':'joy_jump'));if(dr)act(D,t-.3,'cheer');ln(t+.2,M,'Ещё! Ещё!');s.d=t+3.4});
 // 3. полночь: Король выглядывает справа, потом кто-то слева, и наконец он стоит за спиной у Маши
 const PM=[-1.2,1.6],PN=[1.25,1.6],PS=[[-3.6,2.9],[3.9,1.4],BK],PL0=[-2.6,4.35],PR=[[],[PL0],[[2.1,5.3],PL0],[[2.1,5.3],[-1.2,4.95],PL0]][Rx.length],pk0=[2.5,3.4];
 scene({n:'Полночь',k:'midnight',steps:null,...MID},c=>{const{go,turn,act,ln,s}=c;let t=ln(.4,M,'Как поздно! Игрушкам пора спать.');
  [[Sx[1],PS[1],0],[N,PN,.3],[Sx[2],BK,.3],[M,PM,.9],[Sx[0],PS[0],1.7]].forEach(([r,p,d])=>{if(!r)return;const e=go(r,1.6+d,[p]);if(r!==M)act(r,e,'powered_off');t=Math.max(t,e)});if(dr)act(D,1,'conduct');
  s.clock=t+.2;t=ln(t+1.2,M,'Полночь… Почему так темно?');act(M,t-.1,'look_around');
  t=go(K,t+.2,[pk(1)],{...hush,then:'peek_right'})+1.3;turn(M,t-.9,25);t=go(K,t,[SL(1,0)],{face:-90,v:1.3,mv:'sneak'});t=ln(t-.4,M,'Кто там?..')+.1;
  const z=Rx[0]||K,left=z!==K;if(left){t=go(z,t,[pk(-1)],{...hush,then:'peek_left'})+1.3;turn(M,t-.9,155);t=go(z,t,[SL(-1,0)],{face:-90,v:1.4,mv:'sneak'})}
  else{turn(M,t-.2,-90);const e=go(K,t-.3,[gate(1),[2.2,3.95],[0,3.75],[-2.1,4.3],gate(-1),SL(-1,0)],{v:1.5,mv:'sneak'});t=go(K,e+.2,[pk(-1)],{...hush,then:'peek_left'})+1.2;turn(M,t-.8,155)}
  t=ln(t-.2,M,'Никого… Ребята, вы кого-нибудь видели?')+.2;turn(M,t-3.4,-90);const sd=left?1:-1;t=go(K,t-3,sd>0?[gate(1),[2,3.95],[-.9,3.75]]:[gate(-1),[-2,4.3],[-.9,3.75]],{v:1.15,mv:'sneak',then:'menacing_entry'});
  s.hold=[t-.4,'Дети кричат: «Сзади!»'];s.wide=[[t-2.5,t+2.4]];t+=2.6;act(M,t-.6,'freeze');turn(M,t,80,120);act(M,t+.9,'scared');turn(K,t-.4,-90);act(K,t+.3,'laugh');s.boo=t+.8;t=ln(t+1,K,'Я Мышиный король! Отдавай все конфеты!');act(K,t-.6,'chest_beat');
  Rx.forEach((r,i)=>{const p=PR[i];go(r,Rx[1]?t+.9+i:t-1.6,[...(i===2?[[-4.1,5.75]]:i?[[-4.6,5.1]]:[]),gate(-1),...(p[0]>0?[[-2,4.75],[-.2,4.2],[.9,4.5]]:[]),p],{v:1.5,then:'hind_legs'})});
  const f=go(M,t-.2,[[-2,1.1],[-2.7,1.3]],{v:1.5,mv:'flee',then:'scared',end:20});go(K,t+.1,[[.6,3.75],[1.8,3.75],pk0],{v:1,end:-150,then:'chest_beat'});t=ln(t+.1,M,'Щелкунчик, проснись! Мыши!');s.nwake=t;act(N,t,'wake_up');Sx.forEach((r,i)=>act(r,t+.5+.3*i,'wake_up'));
  t=Math.max(t+1.8,f);t=go(N,t,[[.3,1.95]],{end:30,then:'sabre_up'});if(dr)act(D,t,'scared');t=ln(t-.4,N,'Не бойся, Маша! К бою!');Sx.forEach(r=>act(r,t-1.4,'on_guard'));s.d=t+.5});
 // 4. битва: три атаки без касания, батарея садится, зал заряжает Щелкунчика хлопками
 const F=[.9,2.6];
 scene({n:'Битва',k:'battle',...WAR},c=>{const{go,turn,act,ln,s}=c;act(M,0,'cheer');turn(M,0,30);Rx.forEach((r,i)=>{act(r,0,i%2?'hind_legs':'jump_back')});if(dr)act(D,0,'cheer');
  let t=ln(.2,K,'Ха! Ты всего лишь игрушка!');act(K,.1,'laugh');s.fight=[t-1,0];
  const xy=(r,p,b,v,mv,then)=>go(r,b,[p],{v,mv,then,face:r===N?30:-150,end:r===N?30:-150,a:2.6});
  let e=Math.max(xy(N,[1,2.35],t,1.3,'fencing','fencing'),xy(K,[2.95,3.6],t+.15,1.3,'jump_back','air_punches'));t=e+1.4;
  e=Math.max(xy(K,[1.95,3.2],t,1.2,'air_punches','high_kick'),xy(N,[-.3,1.8],t-.1,1.3,'jump_back','on_guard'));t=ln(e+.2,N,'Не догонишь!')+.6;
  // кружат друг вокруг друга лицом к лицу
  const A=215,R=1.2,nx=[F[0]+R*Math.cos(A*D2R),F[1]+R*Math.sin(A*D2R)],kx=[2*F[0]-nx[0],2*F[1]-nx[1]];xy(N,nx,t,1,'sabre_up','fencing');e=xy(K,kx,t,1,'chest_beat','air_punches')+.4;const Tc=8.4,w=u=>mix(u,ss(u),.7);
  swing(c,N,e,Tc,F,R,u=>A+360*w(u),a=>a-180);swing(c,K,e,Tc,F,R,u=>A+180+360*w(u),a=>a-180);act(N,e,'fencing');act(K,e,'air_punches');t=e+Tc;s.fight[1]=t;
  act(N,t,'low_battery');s.low=t+.4;t=ln(t+.7,N,'Батарея… почти… на нуле…')+.2;go(K,t-1.6,[pk0],{face:-150,end:-150,v:.8,then:'laugh'});act(M,t-1.4,'scared');turn(M,t,-90);act(M,t,'clap');Sx.forEach(r=>act(r,t,'scared'));
  t=ln(t,M,'Он разрядился! Ребята, хлопайте, это зарядка!')+.1;s.chg=[t,t+6.5];s.wide=[[t-.4,t+6]];act(M,t,'clap');if(dr)act(D,t,'clap');Sx.forEach(r=>act(r,t,'clap'));act(K,t,'nervous');Rx.forEach(r=>act(r,t,'idle'));t+=6.5;act(N,t-1.4,'wake_up');act(N,t+1.6,'super_jump');t=ln(t+.2,N,'Заряд — сто процентов!');act(K,t-1,'scared');act(M,t,'joy_jump');t=ln(t+.2,K,'С-сколько?!');s.d=t+.6});
 // 5. поражение: Король не падает, а убегает; одна мышь путает сторону
 scene({n:'Победа',k:'rout',...WAR,amb:[.26,.14,.12],key:[1.05,.6,.45]},c=>{const{go,turn,act,ln,s}=c;act(N,0,'sabre_up');Sx.forEach(r=>act(r,0,'toy_march'));act(K,0,'scared');
  let t=ln(.1,N,'Рота, вперёд!');go(N,.5,[[.75,2.25]],{face:30,end:30,then:'fencing'});go(K,.7,[[2.95,3.28]],{face:-150,end:-150,v:.8,mv:'jump_back',then:'scared'});act(M,t-1.4,'throw_slipper');turn(M,t-1.6,25);s.shoe=t+1;t=ln(t-.2,M,'А вот тебе туфелька!');
  t=Math.max(t,s.shoe+1.6);s.hit=t-.1;act(K,t,'fall_defeated');act(K,t+.1,'jump_back');t=ln(t,K,'Ай! Туфелькой?! Спасайся, кто может!');const u=t-1.6;go(K,u+(Rx[1]?.8:0),inw(1,0),{v:1.4,mv:'flee',then:'nervous'});
  // мыши пришли слева, норка там; но одна со страху бежит к зрителям
  if(Rx[1])go(Rx[0],u-.3,inw(1,1),{v:1.7,mv:'flee'});const zr=Rx[Rx.length-1];
  let e=u+3;if(zr){let q=go(zr,u+.4,[[-1.7,3.5],[-1,3.3]],{v:1.6,mv:'flee',then:'freeze'});if(Rx[2])go(Rx[1],u+1.6,inw(-1,1),{v:1.6,mv:'flee'});act(zr,q+.5,'look_around');turn(M,q-.2,60);act(M,q-.1,'scold');const l=ln(q+.1,M,'Не туда! Норка вон там!');q=go(zr,l-.8,[[-1.9,4.3],...inw(-1,0)],{v:1.7,mv:'flee'});e=Math.max(l,q-1.4);s.wide=[[u+.6,l+.6]];turn(M,l,-90);act(M,l,'laugh')}
  t=Math.max(e,t+.4);turn(N,t-.3,-90);turn(M,t-.2,-90);act(N,t,'victory');act(M,t+.2,'joy_jump');Sx.forEach(r=>act(r,t+.1,'victory'));if(dr)act(D,t,'clap');s.win=t;t=ln(t+.3,N,'Победа! Спасибо, ребята!');s.d=t+1.4});
 // 6. вальс: пара кружит в центре, остальные ходят вокруг
 const C=[0,2.5],Rw=1.08,W=[Sx[0],dr?D:Sx[2],Sx[1]];
 scene({n:'Снежный вальс',k:'waltz',b:.42,sn:.9,duo:[M,N],...SNOW},c=>{const{go,turn,act,ln,s}=c,B0=[155,90,25];W.forEach((r,i)=>{if(!r)return;const a=B0[i]*D2R,p=[C[0]+3.35*Math.cos(a),C[1]+3.35*Math.sin(a)];go(r,.4+.3*i,i===2&&cur[r][0]>3.5?[[3.9,2.6],p]:[p],{end:B0[i]-180,then:'idle',v:.9})});
  let e=Math.max(go(N,.6,[[.95,2.3],[Rw,C[1]]],{end:-180,v:.8,then:'bow'}),go(M,.3,[[-1.9,1.9],[-Rw,C[1]]],{end:0,v:.8}));let t=ln(.5,N,'Маша, ты спасла меня.');t=ln(Math.max(t,e-.6),M,'Мы вместе справились. Потанцуем?')+.1;act(M,t-.6,'offer_hand');act(N,t-.4,'offer_hand');t+=1;s.waltz=t;const T=19.3,w=u=>mix(u,ss(u),.55);
  swing(c,M,t,T,C,Rw,u=>180+900*w(u),a=>a+180);swing(c,N,t,T,C,Rw,u=>900*w(u),a=>a+180);act(M,t,'waltz');act(N,t,'waltz');
  W.forEach((r,i)=>{if(!r)return;const B1=[165,115,65][i];swing(c,r,t,T,C,3.35,u=>B0[i]+22*Math.sin(u*TAU*1.5)*ss(u,0,.1)*(1-ss(u,.8,1))+(B1-B0[i])*ss(u,.7,1),a=>a-180);act(r,t,r===D?'conduct':'waltz')});t+=T;s.wend=t;
  turn(M,t+.1,-90);turn(N,t+.1,-90);act(M,t,'bow');act(N,t,'bow');W.forEach(r=>{if(r){act(r,t,'clap');turn(r,t,-90)}});go(K,t-2.4,[pk(1)],{...hush,then:'peek_right'});s.d=t+3.4});
 // 7. сладости: Король просится на праздник, Маша идёт за ним; парад и поклоны по одному
 scene({n:'Сладости и финал',k:'sweets',cf:1,sn:.5,duo:[M,N],bows:[],...SWEET},c=>{const{go,turn,act,ln,s}=c;act(K,0,'peek_right');W.forEach(r=>r&&act(r,0,'clap'));
  let t=ln(.4,N,'Добро пожаловать в страну сладостей!')+.1;s.fairy=t;act(M,t,'dance_fairy');act(N,t,'clap');t+=7.2;act(M,t,'idle');W.forEach(r=>r&&act(r,t,ID[r]));
  t=go(K,t-1.6,[gate(1),[3,4.2]],{v:.7,end:-150,mv:'sneak',then:'shy_big'});turn(N,t-.4,30);turn(M,t-.2,45);t=ln(t-.2,K,'А мне… можно с вами?')+.1;act(N,t-.3,'sabre_up');t=ln(t,N,'Стой! Ни шагу!')+.1;act(M,t,'scold');turn(M,t-.2,180);t=ln(t,M,'Подожди. Он же по-хорошему просит.');act(N,t-.4,'idle');
  turn(M,t-.4,45);act(K,t,'sorry');t=ln(t+.2,K,'Я больше не буду. Честное мышиное!')+.1;t=go(M,t-1,[[1.45,2.72]],{end:45,then:'offer_hand'});t=ln(t,M,'Праздник — для всех! Идём!');act(K,t-1,'joy_jump');act(N,t-.6,'clap');
  // по местам: Маша впереди, Король справа от неё, Щелкунчик слева
  const L=who.length,sp=TRL/L,o=[Rx[1]&&Rx[0],Sx[1],Sx[2],dr&&D,Sx[0],Rx[Rx.length-1],Rx[2]&&Rx[1]].filter(Boolean),ord=[M,K,...o,N];ord.forEach((r,i)=>ph[r]=(i>L/2?i-L:i)*sp);
  const to=(r,b,via=[])=>go(r,b,[...via,track(ph[r]).slice(0,2)],{v:V[r]*1.1});let e=t;
  const T1=t,G1=o.filter(r=>!isR(r)),J=T1+2.6+G1.length;go(N,T1,[[-2.15,1.5]],{v:1.1});e=Math.max(e,to(M,T1+.8));e=Math.max(e,to(K,T1+1.7));G1.forEach((r,i)=>e=Math.max(e,to(r,T1+2.6+i)));e=Math.max(e,to(N,J));
  o.filter(isR).forEach((r,i)=>{const x=cur[r][0];e=Math.max(e,to(r,x>0?T1+3:J+.5+1.1*(Rx[1]?i-1:0),outw(x>0?1:-1,Math.abs(x)>5.5?1:0)))});
  t=ln(Math.max(T1+1,e-1),N,'Тогда — танцуют все!');s.trepak=t;ord.forEach(r=>{act(r,t,'trepak_arms');act(r,t+3.2,'trepak_kicks');act(r,t+6.4,'squat_dance')});t+=9.6;s.parade=t;t=ring(c,t,ord,TRL,{v:1.3,mv:'trot',then:null});ord.forEach(r=>act(r,t-.4,r===K?'chest_beat':'star_jump'));t+=3.2;
  // поклоны: дорожка подвозит к середине по одному, Маша последняя
  s.cred=t;for(let i=0;i<L;i++){const r=ord[(i+1)%L];t=ring(c,t,ord,-sp,{v:1.25,mv:'clap',then:null});ord.forEach(q=>act(q,t-.45,q===r?'final_bow':'clap'));s.bows.push([t-.4,r]);t+=2.3}
  t=ln(t+.9,M,'Это был сон?')+.1;ord.forEach(q=>act(q,t-2,'idle'));t=ln(t,N,'Нет. Это были роботы!')+.2;const u=t;t=ln(t,ALL,'До новых встреч!');ord.forEach(q=>act(q,u+.1,'super_jump'));ord.forEach(q=>act(q,u+2.6,'final_pose'));s.fin=u+2.6;s.d=u+6});
 return{SC:SCN,START,PATH,spec(){}}}
const NUT={id:'nut',name:'Щелкунчик',cast:castNut,make:makeNut,off:()=>'idle',
 pre:[['Два G1 и Go2',['g1_1','g1_2','go2_1']],['Трое: R1, Bumi, T800',['r1','bumi','t800']],['4 гуманоида и собака',['h2','r1','t800','bumi','go2_1']],['Шестеро',['g1_1','x2_1','r1','t800','bumi','go2_1']]],
 need:'Нужны хотя бы 2 гуманоида: на роли Маши и Щелкунчика.',time:'«Щелкунчик» идёт около 6 минут. В зале будет длиннее: дети считают, кричат «Сзади!» и хлопками заряжают Щелкунчика.'};
