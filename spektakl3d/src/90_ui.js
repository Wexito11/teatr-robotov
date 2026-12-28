/* ---------- интерфейс ---------- */
const fmt=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0'),IC={p:'<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg>',s:'<svg viewBox="0 0 24 24"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>'};
let lastI=-1,lastS='';
function ui(){const i=scene(t),s=SC[i];sayNow=lineAt(t);$('seek').value=t;$('clock').textContent=fmt(t)+' / '+fmt(END);
 const nm=x=>x+(!has(x)?' (голос)':''),q=sayNow&&started?nm(sayNow[1])+': '+sayNow[2]:'';if(q!==lastS){lastS=q;$('sub').firstElementChild.textContent=q}
 const mk2=i+Object.values(roles).map(x=>moveName(x,t)).join();if(mk2!==lastM){lastM=mk2;cards(i)}
 if(i!==lastI){lastI=i;[...$('sc').children].forEach((b,j)=>{b.setAttribute('aria-current',j===i);if(j===i&&$('sc').scrollWidth>$('sc').clientWidth)$('sc').scrollTo({left:b.offsetLeft-$('sc').offsetLeft-20,behavior:calm?'auto':'smooth'})});
  $('nt').textContent='На сцене: '+s.n;$('gl2').replaceChildren(...s.l.filter(l=>heard(s,l)).map(l=>{const b=document.createElement('button'),c=document.createElement('b'),p=document.createElement('span');c.textContent=nm(l[1]);p.textContent=l[2];b.append(c,p);b.onclick=()=>seek(s.t+l[0]-.05);return b}))}}
let lastM='';
function cards(i){$('nl').replaceChildren(...Object.entries(roles).map(([id,r])=>{const d=document.createElement('div'),b=document.createElement('b'),p=document.createElement('span'),m=document.createElement('div');b.textContent=r;p.textContent=BOT[id][0];m.textContent=SAY[moveName(r,t)].replace(/^./,c=>c.toUpperCase())+(BOT[id][1]==='x2'?'. Лицо: '+EMOR[emo(r,t)]:'');d.append(b,p,m);return d}))}
function setPlay(v){playing=v;$('play').innerHTML=v?IC.s:IC.p;$('play').setAttribute('aria-label',v?'Пауза':'Воспроизвести');if(v){if(!started){started=true;$('go').hidden=true;$('go').style.display='none';t=0}if(t>=END-.05)t=0;audioOn()}else cue()}
function seek(x){started=true;$('go').style.display='none';t=cl(x,0,END-.01);cue();ui();once()}
function drawCast(){$('cast').querySelectorAll('[data-id]').forEach(b=>{const id=b.dataset.id,on=!!roles[id];b.setAttribute('aria-pressed',on);b.querySelector('small').textContent=on?roles[id]:'в резерве'});
 const n=f=>`${Object.keys(roles).filter(f).length} из ${ORDER.filter(f).length}`;$('nh').textContent=n(x=>!dog(x));$('nd').textContent=n(dog)}
const MAXR=6; // гуманоиды и собаки вместе
function setCast(c){c=ORDER.filter(x=>c.includes(x));let e='';if(c.length<3)e='Нужно не меньше 3 роботов: сначала добавьте другого.';else if(c.length>MAXR)e=`На площадку помещается не больше ${MAXR} роботов: сначала уберите одного.`;else if(!assign(c))e=PL_.need;$('msg').textContent=e;if(e)return;
 const i=started?scene(t):-1,f=i<0?0:(t-SC[i].t)/SC[i].d;cast=c;setRoles(c);if(i>=0){const j=Math.min(i,SC.length-1);t=SC[j].t+f*SC[j].d}score();if(ac)cue();chrome();lastI=-1;lastM='';drawCast();ui();once()}
const pick=(el,f)=>{$(el).innerHTML=ORDER.filter(f).map(id=>`<button data-id="${id}" aria-pressed="false"><img alt="" width="66" height="100"><span>${BOT[id][0]}<small></small></span></button>`).join('');
 $(el).onclick=e=>{const b=e.target.closest('button');if(b)setCast(cast.includes(b.dataset.id)?cast.filter(x=>x!==b.dataset.id):[...cast,b.dataset.id])}};
pick('bots',x=>!dog(x));pick('dogs',dog);
$('pre').onclick=e=>{const b=e.target.closest('button');if(b)setCast(PL_.pre[b.dataset.i][1])};
$('sc').onclick=e=>{const b=e.target.closest('button');if(b)seek(SC[b.dataset.i].t+.01)};
const PLAYS=[TER,NUT];
function chrome(){$('seek').max=END;$('sc').innerHTML=SC.map((s,i)=>`<button data-i="${i}">${s.n}</button>`).join('');$('pre').innerHTML=PL_.pre.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');[...$('pl').children].forEach((b,i)=>b.setAttribute('aria-pressed',PLAYS[i]===PL_));$('tm').textContent=PL_.time}
function setPlay2(p){if(PL_===p)return;if(playing)setPlay(false);PL_=p;setRoles(ORDER.filter(x=>cast.includes(x)));score();if(ac)cue();t=0;started=false;$('go').hidden=false;$('go').style.display='';chrome();lastI=-1;lastM='';lastS='-';$('msg').textContent='';drawCast();ui();once()}
$('pl').onclick=e=>{const b=e.target.closest('button');if(b)setPlay2(PLAYS[[...$('pl').children].indexOf(b)])};
$('cam').innerHTML=Object.entries(CAMS).map(([k,v])=>`<button data-k="${k}" aria-pressed="${k===cam}">${v[0]}</button>`).join('');
$('cam').onclick=e=>{const b=e.target.closest('button');if(!b)return;cam=b.dataset.k;orb={a:0,e:0,z:1};[...$('cam').children].forEach(x=>x.setAttribute('aria-pressed',x===b));once()};
$('go').onclick=()=>setPlay(true);$('play').onclick=()=>setPlay(!playing);$('seek').oninput=e=>seek(+e.target.value);
$('snd').onclick=()=>{sound=!sound;$('snd').setAttribute('aria-pressed',sound);if(sound&&playing)audioOn();else if(ac)cue()};
$('vo').onclick=()=>{voice=!voice;$('vo').setAttribute('aria-pressed',voice);if(!voice)hush()};
$('mk').onclick=()=>{marks=!marks;$('mk').setAttribute('aria-pressed',marks);once()};
const pt=new Map();cv.onpointerdown=e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const o=[...pt.values()],d0=o.length>1?Math.hypot(o[0][0]-o[1][0],o[0][1]-o[1][1]):0,dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(o.length>1){const d=Math.hypot(o[0][0]-o[1][0],o[0][1]-o[1][1]);orb.z=cl(orb.z*d0/Math.max(d,1),.45,1.5)}else{orb.a=cl(orb.a-dx*.006,-1.9,1.9);orb.e=cl(orb.e+dy*.004,-.5,1.3)}once()};
cv.onpointerup=cv.onpointercancel=e=>pt.delete(e.pointerId);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();orb.z=cl(orb.z*Math.exp(e.deltaY*.004),.45,1.5);once()},{passive:false});
addEventListener('keydown',e=>{if(e.target.closest('button,input'))return;if(e.code==='Space'){e.preventDefault();setPlay(!playing)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setPlay(false)});
let vis=true;new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe($('stage'));
let dirty=30;function once(){dirty=60}
let last=0;function loop(n){const dt=Math.min(.1,(n-last)/1000||0);last=n;slow=dt>.045?slow+1:Math.max(0,slow-2);if(slow>45&&qual){qual--;slow=0}
 if(playing){t+=dt;if(t>=END){t=END-.01;setPlay(false)}pump();voices();ui()}
 if(!calm||playing)clockT+=dt;if(vis&&(playing||dirty>0||!calm)){if(!started&&!calm)t=idleAt();frame(dt);dirty--}requestAnimationFrame(loop)}
const idleAt=()=>{const i=SC.findIndex(s=>s.dance)>=0?SC.findIndex(s=>s.dance):1,a=SC[i].dance??15;return SC[i].t+a+(clockT*.8)%13.5};
// портреты роботов для выбора состава: настоящие модели
function portraits(w=132,h=200,role=null,ang=.5,zm=1){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),W0=cv.width,H0=cv.height;cv.width=w;cv.height=h;const pic={};gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 for(const id of ORDER){const k=BOT[id][1];if(pic[k])continue;Q=[];bare=!role;sayNow=null;const p=POSE(),d=k==='go2',g0={f:0,w:0,fx:0,fz:0,st:1};p.oL=p.oR=.16;const m=RY(I(),d?ang+.45:ang);(d?drawDog:drawMan)(id,role||MY,p,m,g0,1);bare=false;const H=(d?1.12:BOT[id][3]*(role?1.3:1.09))*zm,cy=d?.2:BOT[id][3]*(zm<1?.8:role?.6:.5),ds=H/2/Math.tan(.16)*(d?1.15:1),e=[0,cy+ds*.13,ds],vp=mul(persp(.32,w/h,.1,40),look(e,[0,cy,0]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(.27,.05,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P1.p);const U=P1.u;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shTex);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ledTex);gl.uniform1i(U.sh,1);gl.uniform1i(U.led,0);const far=I();far[12]=99;
  gl.uniformMatrix4fv(U.VP,false,vp);gl.uniformMatrix4fv(U.LVP,false,far);gl.uniform3fv(U.eye,e);gl.uniform3f(U.amb,.3,.3,.31);gl.uniform3f(U.key,.95,.92,.86);gl.uniform3f(U.scr,0,0,0);const z=new Float32Array(18);gl.uniform3fv(U.sP,z.map((_,i)=>i%3===1?5:0));gl.uniform3fv(U.sT,z);gl.uniform3fv(U.sC,z);gl.uniform1f(U.flr,0);gl.uniform1f(U.mir,0);
  for(const o of Q){gl.uniformMatrix4fv(U.M,false,o[1]);gl.uniform3fv(U.col,o[2]);gl.uniform1f(U.em,o[3]);if(!o[0].t)gl.vertexAttrib4f(3,0,.5,1,1);gl.bindVertexArray(o[0].a);gl.drawElements(gl.TRIANGLES,o[0].n,o[0].t||gl.UNSIGNED_INT,o[0].o||0)}
  x.drawImage(cv,0,0);pic[k]=c.toDataURL('image/jpeg',.86)}
 cv.width=W0;cv.height=H0;W=H=0;if(!role&&w===132)for(const b of $('cast').querySelectorAll('[data-id]')){const i=b.querySelector('img');i.src=pic[BOT[b.dataset.id][1]]}return pic}
async function boot(d){if(d?.play==='nut')PL_=NUT;if(d&&d.cast&&assign(ORDER.filter(x=>d.cast.includes(x)))){cast=d.cast;setRoles(ORDER.filter(x=>cast.includes(x)));if(d.started){started=true;$('go').style.display='none';t=cl(+d.t||0,0,END-.01)}}else setRoles(ORDER.filter(x=>cast.includes(x)));
 if(!started)t=idleAt();score();chrome();$('play').innerHTML=IC.p;drawCast();ui();
 if(gl){setup();try{await loadModels()}catch(e){console.error(e);$('load').textContent='Модели роботов не загрузились. Обновите страницу в свежей версии Chrome, Edge, Firefox или Safari.';return}
  $('load').remove();portraits();frame(0);document.fonts?.load('40px "Yeseva One"','Щ').then(()=>{ledAt=-9;once()});if(!window.TEST)requestAnimationFrame(loop);window.READY=1}}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({cast,t,started,play:PL_.id}));
if(window.TEST)window.SHOW={portraits,clip(type,mv,T,h){const id=ORDER.find(x=>BOT[x][1]===type),d=type==='go2',g0={f:0,w:0,fx:0,fz:0,st:1},o=[];B=.5;dogUp=d?1:0;for(let i=0;i*h<=T+1e-6;i++){const x=i*h,k=ss(x/.6)*(1-ss((x-T+.6)/.6)),q=POSE();MV[mv](q,Math.max(0,x),cl(x/T),0);const p=lerpP(POSE(),q,k),r=(d?rigDog:rigMan)(id,p,g0,RY(I(),spin(mv,cl(x/T),x))),G=r.G[0];o.push([G.map(v=>+v.toFixed(6)),r.R.links.filter(l=>l.c).map(l=>+(r.q[l.c]||0).toFixed(5))])}return{f:o,j:RM[type].links.filter(l=>l.c).map(l=>[l.c,l.n]),ft:(RM[type].ft||[]).map(f=>[RM[type].links[f.i].n,f.p])}},spotAt(x,c){if(c&&c.join()!==SHOW._c){SHOW._c=c.join();setRoles(c)}return Object.keys(roles).map(id=>{const q=spot(id,x);return[q[0],-q[1],BOT[id][2],id,roles[id]]})},play(p){PL_=p==='nut'?NUT:TER;SHOW._c='';setRoles(ORDER.filter(x=>cast.includes(x)));score();chrome();lastI=-1;lastM=''},seqOf,poseAt,rigOf(id,x){const p=poseAt(id,x),[a,b,c]=world(slots[id],x),R=RM[BOT[id][1]];return(dog(id)?rigDog:rigMan)(id,p,gait(slots[id],x,dog(id)?.36:R.leg),RY(T(I(),a,0,b),c+p.turn))},RM,SAY,MV,assign,BOT,ORDER,at,moveName,get SC(){return SC},get END(){return END},get evs(){return evs},get roles(){return roles},ART2,drawLed,led,
 set(x,c,cm,mk){if(c){cast=c;setRoles(c);score();chrome();drawCast()}started=true;$('go').style.display='none';t=x;clockT=x;cam=cm||'dir';marks=!!mk;lastI=-1;lastM='';ledAt=-9;ui();frame(0)},
 view(e,c,x,b){bare=!!b;t=x;clockT=x;const o=camera;SHOW.cam=[e,c];frame(0);bare=false}};
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
