/* ---------- роботы и роли «Щелкунчика»: те же данные, что в director.py ---------- */
// id: [имя, модель, свободный радиус, рост м, цвет корпуса, цвет суставов, голова]
const BOT={
 g1_1:['Unitree G1 № 1','g1',.7,1.32,[.7,.71,.76],[.07,.07,.09],1],
 g1_2:['Unitree G1 № 2','g1',.7,1.32,[.7,.71,.76],[.07,.07,.09],1],
 h2:['Unitree H2','h2',1,1.83,[.62,.65,.7],[.12,.12,.14],.95],
 x2_1:['AgiBot X2 № 1','x2',.7,1.31,[.86,.88,.92],[.13,.15,.2],1.12],
 x2_2:['AgiBot X2 № 2','x2',.7,1.31,[.86,.88,.92],[.13,.15,.2],1.12],
 r1:['Unitree R1','r1',.7,1.23,[.7,.73,.78],[.08,.08,.1],1.05],
 t800:['EngineAI T800','t800',1.1,1.74,[.3,.32,.36],[.07,.07,.08],.92],
 bumi:['Noetix Bumi','bumi',.6,.99,[.95,.9,.82],[.3,.27,.26],1.45],
 booster:['Booster','booster',.7,1.18,[.9,.91,.92],[.1,.1,.12],1.2],
 go2_1:['Unitree Go2 № 1','go2',.6,.42,[.55,.58,.62],[.07,.07,.08],1],
 go2_2:['Unitree Go2 № 2','go2',.6,.42,[.55,.58,.62],[.07,.07,.08],1],
 go2_3:['Unitree Go2 № 3','go2',.6,.42,[.55,.58,.62],[.07,.07,.08],1]};
const TX='Рассказчик',MY='Мышка',LY='Лягушка',ZA='Зайчик',LI='Лисичка',VO='Волчок',BE='Медведь',PU='Щенок';
const N='Щелкунчик',M='Маша',K='Мышиный король',D='Дроссельмейер',R='Мышь',S='Солдатик';
const ROLES={[N]:{r1:10,booster:9,x2:8,g1:11,h2:4,bumi:3,t800:1},[M]:{bumi:10,x2:9,booster:7,r1:6,h2:3,g1:5,t800:1},
 [K]:{t800:10,go2:8,g1:3,h2:7,booster:3,x2:2,r1:2,bumi:1},[D]:{h2:10,g1:5,x2:5,t800:6,r1:3,booster:3,bumi:2},
 [R]:{go2:10},[S]:{g1:8,x2:7,booster:7,r1:6,bumi:6,h2:5,t800:4}};
// Солдатиков и Мышей бывает несколько: у каждого своё имя и свой путь
const SS=[S,S+' 2',S+' 3'],RR=[R,R+' 2',R+' 3'],isS=r=>SS.includes(r),isR=r=>RR.includes(r);
const CORE=[N,M,K],dog=id=>BOT[id][1]==='go2';
function castNut(cast){
 if(cast.filter(c=>!dog(c)).length<2)return null;
 let best=null;const n=cast.length,v=(r,c)=>ROLES[r][BOT[c][1]]||0;
 for(let a=0;a<n;a++)for(let b=0;b<n;b++)for(let c=0;c<n;c++){
  if(a===b||b===c||a===c)continue;
  const core=[cast[a],cast[b],cast[c]],p=core.map((x,j)=>v(CORE[j],x));if(p.some(x=>!x))continue;
  // собаки играют Мышей, гуманоиды Солдатиков, и не больше одного Дроссельмейера
  const rest=cast.filter(x=>!core.includes(x)),o={};let tot=3*p.reduce((x,y)=>x+y),dr=null,gain=0;
  for(const x of rest){o[x]=dog(x)?R:S;tot+=v(o[x],x);const g=dog(x)?0:v(D,x)-v(S,x);if(!dog(x)&&(g>gain||g===gain&&!dr)){gain=g;dr=x}}
  if(dr&&gain>=0){o[dr]=D;tot+=gain}
  if(!best||tot>best[0])best=[tot,Object.fromEntries([...core.map((x,j)=>[x,CORE[j]]),...rest.map(x=>[x,o[x]])])]}
 if(!best)return null;const k={};for(const x of cast){const r=best[1][x];if(r===S||r===R){const i=k[r]=(k[r]??-1)+1;best[1][x]=(r===S?SS:RR)[i]}}return best[1];
}
const ALL='Все';
const SAY={peek_left:'выглядывает влево',peek_right:'выглядывает вправо',wave_kids:'машет детям',pose_star:'красуется: рука вверх',proud:'гордо стоит, рука на поясе',nervous:'волнуется, переминается',walk_tiny:'быстро семенит',walk_proud:'гордо шагает',walk_nervous:'идёт, озираясь',trot:'бежит вприпрыжку',flee:'убегает, подняв руки',freeze:'замирает',scold:'грозит пальцем',dance_oops:'поворачивается не туда',alone:'стоит один, опустив голову',shy_big:'смущённо мнётся',carry:'несёт бревно',super_jump:'высоко прыгает, поджав ноги',star_jump:'прыгает звёздочкой',jump_turn:'прыгает с разворотом',side_jumps:'прыгает из стороны в сторону',high_kick:'бьёт ногой по воздуху',squat_dance:'танцует вприсядку',cape_bow:'кланяется, взмахнув плащом',magic:'оживляет игрушки',powered_off:'выключен',wake_up:'включается',present_gift:'представляет подарок',toy_march:'марширует, как игрушка',joy_jump:'прыгает от радости',clap:'хлопает в ладоши',cheer:'подбадривает, машет кулаками',victory:'празднует победу',dance_step:'танцует: шаг в сторону и хлопок',dance_robot:'танцует: «робот» руками',dance_wave:'танцует: волна',dance_spin:'танцует: полный поворот',dance_fairy:'танцует: фея Драже',look_around:'осматривается',scared:'пугается',menacing_entry:'грозно выходит',laugh:'хохочет',chest_beat:'бьёт себя в грудь',sneak:'крадётся',hind_legs:'встаёт на задние лапы',sabre_up:'поднимает саблю',on_guard:'стоит на страже',fencing:'фехтует без касания',air_punches:'бьёт по воздуху',low_battery:'теряет заряд',jump_back:'отпрыгивает назад',throw_slipper:'делает жест броска; туфелька летит на экране',fall_defeated:'падает побеждённым',bow:'кланяется',offer_hand:'протягивает руку',waltz:'танцует вальс',conduct:'дирижирует',shy:'робко подходит',trepak_arms:'танцует трепак: руки скрещены',trepak_kicks:'танцует трепак: выбросы ног',final_pose:'замирает, подняв руки',fist_up:'поднимает кулак',final_bow:'кланяется зрителям',hidden:'ждёт в темноте',defeated:'побеждён, остаётся в темноте',idle:'слушает',talk:'говорит',knock:'стучит в дверь',build:'строит: поднимает и кладёт бревно',climb:'лезет на крышу',sorry:'опускает голову и просит прощения',listen:'слушает ответ зала',stomp:'идёт тяжёлым шагом',horovod:'идёт в хороводе'};
