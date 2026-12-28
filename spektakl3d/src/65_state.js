/* ---------- состояние ---------- */
const ORDER=Object.keys(BOT);
let cast=['g1_1','x2_1','t800','bumi','go2_1'],slots={},t=36,playing=false,started=false,clockT=0,marks=false,cam='dir',orb={a:0,e:0,z:1},eye=[0,2.4,9],tgt=[0,1.4,-3],VP=I();
const setRoles=c=>{roles=assign(c);stageUp();slot()};
function slot(){slots={};let n=1;for(const id in roles)slots[id]=PATH[roles[id]]?roles[id]:'E'+n++}
const lit={};
const world=(k,tt)=>{const[x,y,a]=at(k,tt);return[x,-y,(a+90)*D2R]};
const offst=(id,tt)=>(([x,y])=>wing(x,y)&&Math.abs(x)>WX+.45)(at(slots[id],tt)); // стоит за шторой
const spot=(id,tt,p=poseAt(id,tt))=>{const[x,z,a]=world(slots[id],tt),q=p.sx*(dog(id)?.35:BOT[id][3]/1.8);return[x+Math.cos(a)*q,z-Math.sin(a)*q,a]};
const CAMS={dir:['Режиссёр'],pub:['Зал'],lado:['Сбоку'],alto:['Сверху']};
const DANCE=/dance|waltz|trepak|horovod|build/;let shotK='',shotA=0;
function camera(asp,dt){
 const f=32*D2R,fit=5.05/(Math.tan(f/2)*asp),i=scene(t);let a=0,e=.12,d=Math.max(fit+2.6,10.6),c=[0,1.75,-3.8];
 if(!calm&&(cam==='pub'||cam==='dir'))a=.09*Math.sin(clockT*.13);
 let key=cam;
 if(cam==='dir'){const lt=t-SC[i].t,al0=Object.keys(roles),al1=al0.filter(x=>!offst(x,t)),all=al1.length?al1:al0,l=sayNow,pe=al0.find(x=>/^peek/.test(moveName(roles[x],t))),who=l&&all.find(x=>roles[x]===l[1]);let ids=null,wide=1.5;const all0=SC[i].wide&&SC[i].wide.some(([a,b])=>lt>a&&lt<b);
  if(all0)key='wide'+i;
  else if(SC[i].alone&&lt>SC[i].alone){ids=all.filter(x=>roles[x]===BE);wide=3.2;key='alone'}
  else if(who){ids=[who];key='s'+l[0]+i;wide=1.9}
  else if(pe&&!SC[i].steps){ids=[pe];key='pe'+pe;wide=2.9}
  else if(!SC[i].fight&&/flee|sneak/.test(all.map(x=>moveName(roles[x],t)).join())){key='run'+i}
  else if(SC[i].fight&&lt>SC[i].fight[0]&&lt<SC[i].fight[1]){const n=Math.floor(lt/3.6)%3;key='b'+n;if(n<2)ids=all.filter(x=>roles[x]===N||roles[x]===K);wide=n?1.3:2;a=n?-.5:.35}
  else{const dn=all.filter(x=>DANCE.test(moveName(roles[x],t))),n=Math.floor(lt/4)%4;key='d'+n+i;if(dn.length>1){ids=n===2?dn.filter(x=>(SC[i].duo||[]).includes(roles[x])):dn;if(!ids.length)ids=dn;a=[0,-.38,.3,.12][n];wide=n===2?1.5:n?1.7:2.4}else{key='p'+i;ids=n%2?all:null;wide=2.2}}
  if(ids){const L=ids.map(x=>({p:spot(x,t),h:Math.max(dog(x)?.8:BOT[x][3]*1.2,.9)})),xs=L.map(q=>q.p[0]),w=Math.max(...xs)-Math.min(...xs)+wide,h=Math.max(...L.map(q=>q.h));c=[(Math.max(...xs)+Math.min(...xs))/2,h*.47,L.reduce((s,q)=>s+q.p[1],0)/L.length];d=Math.max(w/2/(Math.tan(f/2)*asp),h*(who?.72:.85)/Math.tan(f/2))+.7;e=.07;if(who){const q=((L[0].p[2]+Math.PI)%TAU+TAU)%TAU-Math.PI;if(key!==shotK){const a0=cl(q*.55,-.75,.75),ot=all.filter(x=>x!==who).map(x=>[spot(x,t),dog(x)?.35:.45]);let b=[99];for(const o of[0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2]){const A=a0+o,ex=c[0]+d*Math.sin(A),ez=c[2]+d*Math.cos(A);let w=Math.abs(o)+(Math.abs(A)>1.15?1:0);for(const[p,r]of ot){const u=cl(((p[0]-ex)*(c[0]-ex)+(p[1]-ez)*(c[2]-ez))/(d*d));const z=Math.hypot(ex+(c[0]-ex)*u-p[0],ez+(c[2]-ez)*u-p[1]);if(z<r&&u<.93)w+=3}if(w<b[0])b=[w,A]}shotA=b[1]}a=shotA}if(!calm)a+=.12*Math.sin(clockT*.35)}}
 if(key!==shotK){shotK=key;dt=0}
 if(cam==='lado'){a=.62;e=.2;d=Math.max(fit*.8+1,9.5);c=[0,1.2,-3.6]}
 if(cam==='alto'){a=0;e=1.35;d=Math.max(fit+1,4.6/Math.tan(f/2));c=[0,0,-3.3]}
 a+=orb.a;e=cl(e+orb.e,.03,1.5);d*=orb.z;
 const E=[c[0]+d*Math.sin(a)*Math.cos(e),c[1]+d*Math.sin(e),c[2]+d*Math.cos(a)*Math.cos(e)];if(E[2]>1.2)E[1]=Math.max(E[1],.95+.33*(E[2]-1.2));const k=dt?1-Math.exp(-dt*3.2):1;
 eye=eye.map((x,j)=>mix(x,E[j],k));tgt=tgt.map((x,j)=>mix(x,c[j],k));VP=mul(persp(f,asp,.3,60),look(eye,tgt))}
let W=0,H=0,ledAt=-9,qual=2,slow=0; // qual падает, если устройство не успевает
function frame(dt){
 if(!gl)return;const dpr=Math.min(devicePixelRatio||1,qual>1?(innerWidth<700?1.6:2):qual?1.2:.8),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h}
 sayNow=lineAt(t);camera(W/H,dt);const i=scene(t),s=SC[i],k=i?ss((t-s.t)/1.2):1,pr=SC[Math.max(0,i-1)],mx=n=>s[n].map((x,j)=>mix(pr[n][j],x,k)*(n==='amb'?1.15:1));
 if(Math.abs(clockT-ledAt)>.04||!dt){ledAt=clockT;drawLed(t);gl.bindTexture(gl.TEXTURE_2D,ledTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,led);gl.generateMipmap(gl.TEXTURE_2D)}
 Q=[];const sP=[],sT=[],sC=[],sc=mx('sp'),ids=Object.keys(roles);
 ids.forEach((id,n)=>{const r=roles[id],p=poseAt(id,t),[x,z,a]=world(slots[id],t),m=RY(T(I(),x,0,z),a+p.turn),R=RM[BOT[id][1]];
  const Mv=q=>LOUD.test(q)?.1:1,[sa,si]=step(r,t);let on=mix(si?Mv(sa[si-1][2]):.1,Mv(sa[si][2]),ss((t-sa[si][0])/.9));if(offst(id,t))on=0;lit[id]=on;if(R)(dog(id)?drawDog:drawMan)(id,r,p,m,gait(slots[id],t,dog(id)?.36:R.leg),on);
  const hy=BOT[id][3]*.5;sP.push(cl(x*.7,-4,4),5.2,-2.2+4.4*ss(-z,2,-1)*0);sT.push(x,hy,z);const v=r===K||isR(r)?[1.15,.55,.5]:[1,1,1];sC.push(...sc.map((q,j)=>q*v[j]*on*1.0))});
 Q.push([wings,I(),[1,1,1],0,.05]);
 while(sP.length<18){sP.push(0,5,0);sT.push(0,0,0);sC.push(0,0,0)}
 let la=null;const all=P=>{la=null;const ro=P===P1;for(const o of Q){const G=o[0];gl.uniformMatrix4fv(P.u.M,false,o[1]);if(ro){gl.uniform3fv(P.u.col,o[2]);gl.uniform1f(P.u.em,o[3]);if(!G.t)gl.vertexAttrib4f(3,o[4]>.95?.85:0,o[4]>.95?.32:.92-.62*o[4],1,1)}if(la!==G.a){la=G.a;gl.bindVertexArray(la)}gl.drawElements(gl.TRIANGLES,G.n,G.t||gl.UNSIGNED_INT,G.o||0)}};
 const mat=(m,r)=>gl.vertexAttrib4f(3,m,r,1,1);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.viewport(0,0,SHN,SHN);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PS.p);gl.uniformMatrix4fv(PS.u.VP,false,LVP);all(PS);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clearColor(.018,.008,.014,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(P1.p);const U=P1.u;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shTex);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ledTex);gl.uniform1i(U.sh,1);gl.uniform1i(U.led,0);
 gl.uniformMatrix4fv(U.VP,false,VP);gl.uniformMatrix4fv(U.LVP,false,LVP);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.amb,mx('amb').map(x=>eye[1]>6.5?x*1.7+.05:x));gl.uniform3fv(U.key,mx('key'));gl.uniform3fv(U.scr,mx('scr'));gl.uniform3fv(U.sP,sP);gl.uniform3fv(U.sT,sT);gl.uniform3fv(U.sC,sC);
 // отражение в полу
 gl.uniform1f(U.flr,0);gl.uniform1f(U.mir,1);const FL=I();FL[5]=-1;const keep=Q;Q=qual<1?[]:Q.map(o=>[o[0],mul(FL,o[1]),o[2],o[3],o[4]]);all(P1);Q=keep;gl.uniform1f(U.mir,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U.flr,1);gl.uniformMatrix4fv(U.M,false,I());gl.uniform3f(U.col,1,1,1);gl.uniform1f(U.em,0);mat(0,.45);tri(setsFloor);gl.disable(gl.BLEND);gl.uniform1f(U.flr,0);
 mat(0,.55);tri(sets);if(eye[1]<4.9)tri(roof);mat(0,.85);if(!(eye[2]>2.4&&eye[1]<1.35))tri(aud);all(P1);
 if(marks)ids.forEach(id=>{const[x,z]=spot(id,t),[sx,sz]=world(slots[id],0),r=BOT[id][2];gl.uniform1f(U.em,1);for(const[a,b,q,c]of[[x,z,r,[.55,.85,1]],[sx,sz,.16,[1,.75,.2]],[sx,sz,.05,[1,.75,.2]]]){gl.uniformMatrix4fv(U.M,false,SCL(T(I(),a,.012,b),q));gl.uniform3fv(U.col,c);tri(mark)}});
 gl.useProgram(PL.p);gl.uniformMatrix4fv(PL.u.VP,false,VP);gl.uniform1i(PL.u.led,0);tri(quadG);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.useProgram(PB.p);gl.uniformMatrix4fv(PB.u.VP,false,VP);gl.uniform3fv(PB.u.eye,eye);
 if(eye[1]<4.9)for(let n=0;n<ids.length;n++){const A=sP.slice(n*3,n*3+3),B=sT.slice(n*3,n*3+3);B[1]=0;const y=nrm(sub(A,B)),l=Math.hypot(...sub(A,B)),x=nrm(crs(y,[0,0,1])),z=crs(x,y),r=l*.075/.5;gl.uniformMatrix4fv(PB.u.M,false,[...x.map(q=>q*r),0,...y.map(q=>q*l),0,...z.map(q=>q*r),0,...A,1]);gl.uniform3fv(PB.u.col,sC.slice(n*3,n*3+3));tri(beam)}
 const am=mix(pr.sn||0,s.sn||0,k);if(am>.02){gl.useProgram(PP.p);gl.uniformMatrix4fv(PP.u.VP,false,VP);gl.uniform1f(PP.u.t,t);gl.uniform1f(PP.u.pr,H/760);gl.uniform1f(PP.u.cf,s.cf?1:0);gl.uniform1f(PP.u.a,am*.8);gl.bindVertexArray(flake.a);gl.drawElements(gl.POINTS,flake.n,gl.UNSIGNED_INT,0)}
 gl.depthMask(true);gl.disable(gl.BLEND);labels()}
const tags={};
function labels(){const box=$('tags'),cw=cv.clientWidth,ch=cv.clientHeight,ps=[];for(const id in tags)if(!roles[id]){tags[id].remove();delete tags[id]}
 for(const id in roles){let e=tags[id];if(!e){e=tags[id]=document.createElement('b');box.append(e)}if(e.dataset.r!==roles[id]){e.dataset.r=roles[id];e.textContent=roles[id]+' ';const q=document.createElement('i');q.textContent=BOT[id][0].replace(/^(Unitree|AgiBot|EngineAI|Noetix) /,'');e.append(q);e.w=0}
  if(!e.w)e.w=e.offsetWidth;const[x,z]=spot(id,t),y=dog(id)?.85:BOT[id][3]*1.2+.12,v=[0,1,3].map(r=>VP[r]*x+VP[4+r]*y+VP[8+r]*z+VP[12+r]);const p={t:talk(roles[id]),e,x:cl((v[0]/v[2]*.5+.5)*cw,e.w/2+4,cw-e.w/2-4),y:(.5-v[1]/v[2]*.5)*ch,o:.35+.65*lit[id]};
  for(let n=0;n<4;n++)for(const q of ps)if(Math.abs(q.x-p.x)<(q.e.w+e.w)/2+4&&Math.abs(q.y-p.y)<24)p.y=q.y-25;ps.push(p)}
 for(const p of ps){p.e.style.transform=`translate(${p.x-p.e.w/2}px,${p.y-22}px)`;p.e.style.opacity=p.o<.36?0:p.o;p.e.className=p.t?'on':''}}

