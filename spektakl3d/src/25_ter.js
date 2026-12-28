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
function makeTer(roles){
 const here=new Set(Object.values(roles)),G=GUEST.filter(r=>here.has(r)),n=G.length,X={2:[-2.7,-.7],3:[-3.2,-1.3,.6],4:[-3.85,-2,-.15,1.7],5:[-4.14,-2.64,-.8,.97,2.8]}[n],BX={2:-3,3:-3.5,4:-3.95,5:-4.1}[n],Y=1.9,six=n===5;
 const W=i=>six?[[-4.1,5.2],[-2.85,6.2],[-1,5.2],[.45,6.2],[1.85,5.2]][i]:[BX+i*1.8,5.3],BS=six?[3.88,5.89]:[3.8,5.4],BD=six?[3.88,3.78]:[3.5,3.7],BF=six?BD:[3.65,3.1],SCN=[],START={},PATH={},who=[...G,BE];
 G.forEach((r,i)=>{START[r]=[...W(i),-90];PATH[r]=[]});START[BE]=[...BS,-90];PATH[BE]=[];
 const scene=(o,mv={},pa={})=>{SCN.push({b:.5,...o,m:mv});for(const r of who)PATH[r].push(pa[r]||[])};
 const DAY={amb:[.3,.3,.28],key:[.82,.78,.68],sp:[.95,.9,.78],scr:[.55,.75,.6]},EVE={amb:[.3,.22,.2],key:[1,.75,.55],sp:[1.15,.85,.6],scr:[.85,.5,.35]},DARK={amb:[.11,.12,.18],key:[.32,.36,.55],sp:[.8,.85,1.1],scr:[.2,.24,.4]},BLUE={amb:[.17,.18,.27],key:[.45,.5,.8],sp:[1,.95,.95],scr:[.25,.32,.6]};
 const off=[[0,'powered_off']];
 // 1. пустой домик
 {const m={[MY]:[[0,'powered_off'],[4.4,'wake_up'],[8.8,'knock'],[12,'idle'],[15.4,'look_around'],[17,'idle'],[20.6,'joy_jump']]};for(const r of who)if(r!==MY)m[r]=off;
 scene({d:24.4,n:'Пустой домик',art:'house',lit:0,open:18,l:[[.6,TX,'Посреди поля стоял теремок. Дверь открыта, а внутри — никого!'],[11.6,MY,'Терем-теремок! Кто в тереме живёт?'],[17,MY,'Тишина… Значит, буду жить я!']],...DAY},m,
  {[MY]:[[6.2,BX,5.3,-90],[8.8,X[0]+.3,3.5,60],[15.3,X[0]+.3,3.5,60],[17,X[0]+.3,3.4,-70],[19.4,X[0]+.3,3.4,-90],[21.6,X[0],Y,-90]]})}
 // 2. гости
 const TALK={[LY]:[[LY,'Тук-тук! Кто в тереме живёт?'],[MY,'Я, Мышка-норушка! А ты кто?'],[LY,'Лягушка-квакушка. Прыгаю через лужи… то есть обхожу: я же робот!'],[MY,'Заходи! Вдвоём веселее.']],
  [ZA]:[[ZA,'А меня пустите? Я Зайчик-побегайчик. Заряд — сто процентов!'],[LY,'Заходи! Втроём ещё веселее.']],
  [LI]:[[LI,'А я Лисичка-сестричка. Хвост пушистый, моторы тихие!'],[MY,'Заходи, Лисичка! Место есть.']],
  [VO]:[[VO,'Р-р-р… Ой, здравствуйте! Кусаться не умею, умею танцевать!'],[LY,'Танцоры нам нужны. Заходи!']]};
 for(let i=1;i<n;i++){const r=G[i];const A=six?5.2:4.2;let c=A+1.6;const l=[];for(const[a,x]of TALK[r]){l.push([+c.toFixed(1),a,x]);c+=say(x)+.45}const d=+(c+4).toFixed(1),m={[r]:[[0,'wake_up'],[A,'knock'],[A+1.6,'idle'],[c,'idle'],[c+2.4,'joy_jump']],[MY]:[[0,'idle'],[c+2,'clap']]},pa={[r]:[[1.8,...W(i),-90],...(six&&r===LI?[[3.2,-.3,5.1,-100]]:[]),[A,X[i],3.5,-150],[c-.3,X[i],3.5,-150],[c+2.2,X[i],Y,-90]]};
  G.forEach((q,j)=>{if(j<i){m[q]??=[[0,'idle'],[c+2,'clap']];pa[q]=[[2.5,X[j],Y,-90],[A,X[j],Y,35],[c,X[j],Y,35],[c+1.6,X[j],Y,-90]]}else if(j>i)m[q]=off});m[BE]=off;
  scene({d,n:r,art:'house',lit:i,open:c+.6,l,...DAY},m,pa)}
 // 3. новоселье
 {const m={[BE]:off};for(const r of G)m[r]=[[0,'idle'],...from(3.5,BAILE.slice(0,3)),[15.5,'jump_turn'],[19.5,'cheer']];scene({d:21.5,n:'Новоселье',art:'party',lit:n,dance:3.5,l:[[.6,MY,'Новоселье! Танцуем!']],duo:[MY,LY],...EVE},m)}
 // 4. медведь
 const l4=[[7,BE,'Тук. Тук. Тук. Я Медведь! Пустите и меня!'],[11.6,MY,'Мишка, ты большой! Домик не выдержит!'],[16,BE,'Я осторожно… на крышу…']],CR=22.4;
 {const m={[BE]:[[0,'powered_off'],[.6,'menacing_entry'],[2.4,'stomp'],[5.4,'knock'],[7,'idle'],[19,'climb'],[CR+.4,'scared'],[CR+3.4,'sorry']]},pa={[BE]:[[2.2,...BS,-90],[5.2,...BD,-150],[16,...BD,-150],[19,...BD,95],[CR+.6,...BD,95],[CR+2.2,...BD,-90]]};
 G.forEach((r,i)=>{m[r]=[[0,'idle'],[2.2,'look_around'],[5.8,'scared'],[8,'idle'],[19,'idle'],[CR,'scared'],[CR+4,'sorry']];pa[r]=[[2.6,X[i],Y,-90],[4.4,X[i],Y,30],[18.6,X[i],Y,30],[20,X[i],Y,75],[CR+.5,X[i],Y,75],[CR+2,X[i],Y-.35,-90]]});
 m[LY]=[...m[LY].slice(0,-1),[CR+3.6,'idle'],[CR+6.4,'sorry']];
 scene({d:CR+7.6,n:'Медведь',art:'bear',lit:n,crack:CR,l:[...l4,[CR+4,LY,'Наш дом…']],...DARK},m,pa)}
 // 5. вопрос залу
 {const m={[BE]:[[0,'sorry'],[4.4,'sorry'],[17.4,'idle'],[23,'wake_up']],[MY]:[[0,'sorry'],[4,'idle'],[10.4,'listen'],[16.6,'clap'],[18,'idle'],[28.2,'cheer']]};for(const r of G)if(r!==MY)m[r]=[[0,'sorry'],[5,'idle'],[10.4,'listen'],[16.4,'idle'],[24,'clap'],[28.2,'cheer']];
 const pa={[MY]:[[3.4,X[0],Y-.35,-90],[5.4,X[0]+(six?-.05:.25),1.05,-90],[21,X[0]+(six?-.05:.25),1.05,-90],[23,X[0],Y,20],[27.4,X[0],Y,20],[28.6,X[0],Y,-90]],[BE]:[[16.4,...BD,-90],[18.4,...BF,-115],[27,...BF,-115],[28.4,...BF,-90]]};
 G.forEach((r,i)=>{if(i)pa[r]=[[16,X[i],Y-.35,-90],[18,X[i],Y,-40],[27,X[i],Y,-40],[28.4,X[i],Y,-90]]});
 scene({d:30.5,n:'Вопрос залу',art:'ruin',ask:[10,17],l:[[1,BE,'Это я сломал…'],[5.6,MY,'Ребята, что надо сказать, если что-то сломал?'],[17.6,BE,'Простите меня! Давайте я помогу построить новый!'],[23.4,MY,'Сердиться — дома не построить. Чиним вместе!']],...BLUE},m,pa)}
 // 6. строим вместе
 {const m={};for(const r of who)m[r]=[[0,'idle'],[3.6,'build'],[13.2,'idle'],[17,'super_jump']];scene({d:19.5,n:'Строим вместе',art:'build',cnt:[5.6,8.8,12],l:[[.5,LY,'Считаем с нами!'],[5.4,ALL,'Раз!'],[8.6,ALL,'Два!'],[11.8,ALL,'Три!'],[14,BE,'Теперь места хватит всем!']],...DAY},m)}
 // 7. хоровод
 const A0=i=>(270+(i-n/2)*360/(n+1))*D2R,RR=six?2.17:2,C=[0,3.5],T0=7,T1=25,ring=(i,u=0)=>{const a=A0(i)+u*TAU;return[C[0]+RR*Math.cos(a),C[1]+RR*Math.sin(a),a/D2R+90]};
 {const m={},pa={};who.forEach((r,i)=>{m[r]=[[0,'cheer'],[1,'idle'],[T0,'horovod'],[T1,'idle'],[33.5,'final_pose'],[36.5,'final_bow']];const h=i<n?[X[i],Y]:BF,a=ring(i),w=(a[2]+90)%360,face=a[2];
   // со своего места наружу по кругу, чтобы пути не пересекались
   const f=face-(face>90?360:0),mid=r===BE?(six?[3.3,5.4]:[2.9,4.9]):six&&i!==2&&i!==3?[[-3.95,4.6],[-2.8,2.8],,,[2.85,2.95]][i]:i===0?[Math.min(-3,a[0]-.8),mix(h[1],a[1],.62)]:[mix(h[0],a[0],.5),mix(h[1],a[1],.4)],q=r===BE||!i?0:six&&i===4?2.6:.8;pa[r]=[[.5+q,...h,-90],[3.7+q*.9,...mid,f],[6.6+q*.4,a[0],a[1],f],[T1,a[0],a[1],f],[T1+1.4,a[0],a[1],-90]]});
 scene({d:40,n:'Хоровод',art:'happy',lit:n+1,cf:1,sn:.55,l:[[26.6,ALL,'Большой — не обижай. Сломал — исправляй. А вместе — веселее!']],duo:[MY,BE],...DAY,amb:[.34,.32,.33],key:[1.1,1,.9]},m,pa)}
 const S7=SCN.length-1;
 return{SC:SCN,START,PATH,spec(k,t){const lt=t-SCN[S7].t;if(lt<=T0||lt>=T1)return;const u=(lt-T0)/(T1-T0),r=ring(who.indexOf(k),mix(u,ss(u),.35));return r}}
}
const TER={id:'ter',name:'Теремок',cast:castTer,make:makeTer,off:()=>'idle',
 pre:[['Два G1 и Go2',['g1_1','g1_2','go2_1']],['Трое: Bumi, G1, T800',['g1_1','t800','bumi']],['4 гуманоида и собака',['g1_1','x2_1','t800','bumi','go2_1']],['Шестеро',['g1_1','x2_1','r1','t800','bumi','go2_1']]],
 need:'Нужны хотя бы 2 гуманоида: на роли Лягушки и Медведя.',time:'Это быстрый просмотр. В зале спектакль будет длиннее: дети отвечают на вопрос и считают вслух.'};

/* ---------- загрузка спектакля ---------- */
let PL_=TER,SC,START,PATH,TRK,END,SPEC,roles={};
const assign=c=>PL_.cast(c);
function stageUp(){const x=PL_.make(roles);({SC,START,PATH}=x);SPEC=x.spec||PL_.spec;let acc=0;for(const s of SC){s.t=acc;acc+=s.d}END=acc;TRK={};for(const k in SEQ)delete SEQ[k];for(const k in GAIT)delete GAIT[k];
 for(const k in PATH){const a=[[0,...START[k]]];PATH[k].forEach((ks,i)=>{const l=a[a.length-1];a.push([SC[i].t,l[1],l[2],l[3]]);for(const q of ks)a.push([SC[i].t+q[0],q[1],q[2],q[3]])});
  const l=a[a.length-1];a.push([END,l[1],l[2],l[3]]);TRK[k]=a}}
function at(k,t){const z=SPEC(k,t);if(z)return z;
 const a=TRK[k];let i=1;while(i<a.length-1&&a[i][0]<t)i++;const p=a[i-1],q=a[i],w=q[0]>p[0]?ss((t-p[0])/(q[0]-p[0])):1;let d=((q[3]-p[3]+540)%360+360)%360-180;return[mix(p[1],q[1],w),mix(p[2],q[2],w),p[3]+d*w]}
const has=x=>x===TX||x===ALL||Object.values(roles).includes(x);
const heard=(s,l)=>PL_===TER||l[1]!==R||has(R);
const lineAt=t=>{const s=SC[scene(t)],lt=t-s.t;for(let i=s.l.length-1;i>=0;i--){const l=s.l[i];if(lt>=l[0])return lt<l[0]+ldur(s,i)&&heard(s,l)?l:null}return null};
const ldur=(s,i)=>Math.min(1+s.l[i][2].length*.075,(s.l[i+1]?.[0]??s.d)-s.l[i][0]-.1);
const scene=t=>{let i=SC.length-1;while(i&&SC[i].t>t)i--;return i};
