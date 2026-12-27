/* ---------- музыка ---------- */
let ac,bus,evs=[],ei=0,sound=true;
const hz=n=>440*2**((n-69)/12);
function score(){evs=[];const E=(tt,i,n,d=.4,v=.5)=>evs.push([tt,i,n,d,v]);let b=SC[0].t;
 // танцевальная основа: бочка, хлопок, бас и аккорды
 const groove=(b,len,q,ch,mel,ml)=>{for(let k=0;k<len/q*2;k++){const T0=b+k*q/2,c=ch[(k>>3)%ch.length];if(T0>=b+len)break;if(k%2===0){E(T0,'kick',0,.2,.9);E(T0,'bs',c-24+(k%4?7:0),q*.8,.65)}else{E(T0,'hat',0,.05,.35);for(const h of[0,4,7])E(T0,'pl',c+h,.12,.3)}if(k%4===2)E(T0,'sn',0,.14,.5)}if(mel)for(let k=0,T0=b;T0<b+len-.05;k++,T0+=ml){const n=mel[k%mel.length];if(n)E(T0,'lead',n,ml*.85,.34)}};
 const caja=(b,len,v)=>{for(let k=0;k<len/.5;k++)E(b+k*.5,'bell',[76,83,88,83,79,83,86,83][k%8],.9,v)};
 if(PL_===TER){const ML=[67,0,71,72,74,0,74,0,76,74,72,71,69,0,69,0,71,0,74,72,71,69,67,0,69,71,69,66,67,0,67,0],soft=(b,len,v=.24)=>{for(let k=0;k<len/.5;k++){const c=[55,55,60,62,55,60,62,55][(k>>2)%8];E(b+k*.5,k%2?'pl':'bs',k%2?c+(k%4===1?16:12):c-12,.45,k%2?v:v*1.1)}},tune=(b,len,ml,v,oc=0)=>{for(let k=0;k*ml<len-.1;k++){const n=ML[k%32];if(n)E(b+k*ml,'bell',n+oc,ml*2.2,v)}};
  for(const s of SC){b=s.t;for(const r in s.m)if(has(r))for(const[q,mv]of s.m[r]){if(mv==='knock')for(let k=0;k<3;k++)E(b+q+.16+k*.667,'knock',r===BE?41:57,.2,r===BE?1:.8);if(mv==='stomp'&&q){const nx=(s.m[r].find(z=>z[0]>q)||[s.d])[0];for(let k=0;q+.3+k*.8<nx;k++)E(b+q+.3+k*.8,'kick',0,.35,1)}if(mv==='pose_star')[79,83,86,91].forEach((n,k)=>E(b+q+.1+k*.07,'bell',n,.9,.3));if(/^peek/.test(mv)&&s.art!=='bear')[72,75].forEach((n,k)=>E(b+q+k*.16,'pl',n,.3,.5));if(mv==='sneak'&&s.art==='house')for(let k=0;k<8;k++)E(b+q+.1+k*.3,'pl',[52,55,58,55][k%4],.15,.4);if(mv==='alone'&&s.alone)E(b+q+1.2,'st',52,2.4,.16)}
   if(s.art==='house'){soft(b,s.d-.4);if(!s.lit)tune(b,6,.5,.3,12);if(s.open)tune(b+s.open,3.6,.25,.32,12)}
   if(s.art==='party'){const D=s.dance;soft(b,D-.1);groove(b+D,s.oops-D,.5,[55,60,62,55],ML,.25);E(b+s.oops,'gong',41,.6,.5);[67,66,65,64].forEach((n,k)=>E(b+s.oops+.1+k*.22,'br',n-12,.3,.3));groove(b+s.again,s.d-s.again-.25,.5,[55,60,62,55],ML,.25)}
   if(s.art==='bear'){for(const x of s.steps){E(b+x,'kick',0,.5,1.2);E(b+x,'gong',29,1.1,1);E(b+x,'crash',0,.25,.12)}E(b+5,'pad',40,8,.36);[52,53].forEach((n,k)=>E(b+s.hold[0]+k*.2,'st',n,1.4,.25));E(b+s.hold[0]+7,'pad',43,Math.max(2,s.up-s.hold[0]-7),.3);E(b+s.up,'tr',38,s.crack-s.up,.4);E(b+s.crack,'crash',0,1.4,1);E(b+s.crack,'gong',36,3,.9);E(b+s.crack+.1,'kick',0,.3,1);for(let k=0;k<14;k++)E(b+s.crack+.6+k*.22,k%2?'pl':'bs',[64,67,63,66,62,65,61,64][k%8]-(k%2?0:12),.18,.5*(1-k/20))}
   if(s.art==='ruin'){E(b,'pad',52,8,.32);[64,67,66,64,59].forEach((n,k)=>E(b+1.5+k*1.4,'bell',n,1.6,.24));for(let k=0;k<6;k++)E(b+s.ask[0]+.4+k,'bell',k%2?79:83,.5,.16);E(b+s.ask[1]+.4,'pad',55,7,.3);tune(b+s.heart,s.d-s.heart-.4,.5,.3,12);soft(b+s.heart,s.d-s.heart-.4)}
   if(s.art==='build'){soft(b,2.4);for(let k=0;k<3;k++){const c=[55,60,62][k],f=k?s.cnt[k-1]+1.2:2.2;groove(b+f,s.cnt[k]-f-.6,.4,[c],0,0);const h=b+s.cnt[k];E(h,'knock',45,.3,1);E(h,'kick',0,.3,1);for(const n of[0,4,7,12])E(h,'br',c+12+n,.7,.22)}[67,71,74,79,83].forEach((n,k)=>E(b+s.roof+k*.1,'st',n,3.4,.2));tune(b+s.roof+3,s.d-s.roof-3.3,.25,.3,12)}
   if(s.art==='happy'){const[r0,r1]=s.ring,rl=r1-r0;soft(b,r0-.2);groove(b+r0,rl,.5,[55,60,62,55],ML,.25);for(let k=0;k<rl*2;k++)if(k%4===3)E(b+r0+k*.5,'sn',0,.1,.35);soft(b+r1+.4,s.out-r1-.5,.16);groove(b+s.out,s.fin-s.out,.45,[60,55,62,55],ML,.225);[67,71,74,79].forEach(n=>{E(b+s.fin,'br',n,2,.26);E(b+s.fin+.3,'st',n,3.4,.24)});E(b+s.fin,'gong',43,3,.5);E(b+s.fin,'kick',0,.3,1)}}
 }else{
 caja(b,14,.3);E(b,'pad',52,7,.4);E(b+7,'pad',50,7,.4);
 b=SC[1].t;caja(b,14.5,.2);for(const o of[13,13.5,14,14.5])E(b+o,'sn',0,.1,.5);
 groove(b+15,14,.5,[55,55,60,62],[79,0,79,83,81,79,78,0,76,0,76,79,78,76,74,0],.25);E(b+29,'br',79,1.4,.36);E(b+29,'br',71,1.4,.3);
 b=SC[2].t;for(let k=0;k<12;k++)E(b+.4+k*.88,'gong',50,2.4,.55);E(b,'tr',40,10,.32);E(b+10,'tr',41,12,.45);for(const o of[6.5,10.8,16])[52,53,56,59].forEach((n,k)=>E(b+o+k*.22,'br',n,k===3?1:.2,.34));
 b=SC[3].t;for(let k=0;k<96;k++){const T0=b+k*.25;if(T0>b+24)break;const low=T0>b+15&&T0<b+21;E(T0,'sn',0,.07,(k%8===0?.5:k%4===0?.35:.16)*(low?.3:1));if(k%4===0){E(T0,'bs',[40,40,41,40][(k>>3)%4],.22,low?.35:.7);if(!low)E(T0,'kick',0,.2,.8)}}
 for(const o of[2.5,8,21])[[0,64],[.75,64],[1,67],[1.5,71],[2,70],[3,64],[3.75,64],[4,68],[4.5,72],[5,71]].forEach(([a,n])=>{if(o+a<24)E(b+o+a,'br',n-12,.4,.38)});for(let k=0;k<6;k++)E(b+15+k,'bell',72-k*2,.6,.35);E(b+23.6,'gong',38,3,.9);[64,68,71,76].forEach((n,k)=>E(b+25+k*.18,'br',n,k===3?2:.2,.36));
 b=SC[4].t;for(let k=0;k<20;k++)E(b+k*.5,'pl',[64,71,76,80,83,80,76,71][k%8]+(k%8?0:0),.9,.26);
 {const q=.42,W=b+10.4,C=[50,50,45,45,47,42,43,45,50,50];for(let k=0;k*q<14.6;k++){const c=C[(k/3|0)%10];E(W+k*q,k%3?'pl':'bs',k%3?c+(k%3===1?16:19):c-12,.3,.55)}[[0,69,2],[2,74,1],[3,78,4],[7,76,1],[8,74,1],[9,73,3],[12,71,2],[14,76,1],[15,79,3],[18,78,2],[20,74,1],[21,76,3],[24,78,2],[26,81,1],[27,83,3],[30,81,2],[32,78,1],[33,74,3]].forEach(([a,n,d])=>{if(a*q<14.2){E(W+a*q,'st',n,d*q*.95,.38);E(W+a*q,'st',n-12,d*q*.95,.2)}})}
 b=SC[5].t;const q=.16; // «Танец феи Драже», Чайковский, 1892
 const F=[[0,79],[1,76],[2,79],[4,78],[6,75],[8,76],[10,74],[11,74],[12,74],[14,73],[15,73],[16,73],[18,72],[19,72],[20,72],[22,71],[23,76],[24,72],[25,76],[26,71]];caja(b,4.6,.2);for(const o of[0,32,64])for(const[a,n]of F){const T0=4.8+(2+a+o)*q;if(T0<19.6)E(b+T0,'bell',n+12,.5,.5)}for(let k=0;k*2*q<14.6;k++)E(b+4.8+k*2*q,'pl',k%2?[59,58,57,55][(k>>2)%4]:40+(k%4?7:0),.2,.44);
 E(b+20,'pad',52,8,.3);[28.4,28.8,29.2,29.6].forEach(o=>E(b+o,'sn',0,.1,.5));groove(b+30,12,.4,[55,55,50,55],[79,78,79,83,81,79,78,76,74,76,78,81,79,74,71,74,84,83,84,88,86,84,83,81,79,78,76,78,79,0,79,0],.2);
 b=SC[6].t;groove(b,14,.5,[60,57,53,55],[84,0,83,84,79,0,76,0,81,0,79,76,77,0,79,83],.25);[72,76,79,84].forEach(n=>E(b+14,'br',n-12,1.8,.26));caja(b+16,5.5,.2);[60,64,67,72].forEach(n=>{E(b+22,'br',n,2,.28);E(b+24.6,'st',n,5,.3);E(b+24.6,'st',n+12,5,.2)});E(b+22,'gong',48,3,.5);E(b+22,'kick',0,.3,1);
 }
 evs.sort((x,y)=>x[0]-y[0])}
function note([,i,n,d,v],w){if(sayNow)v*=.5;const o=ac.createGain();o.connect(bus);const osc=(ty,f,g0,dd,at0=.005,dt=0)=>{const x=ac.createOscillator(),q=ac.createGain();x.type=ty;x.frequency.value=f;x.detune.value=dt;q.gain.setValueAtTime(0,w);q.gain.linearRampToValueAtTime(g0,w+at0);q.gain.exponentialRampToValueAtTime(.0008,w+dd);x.connect(q);q.connect(o);x.start(w);x.stop(w+dd+.05);return q},
 sus=(ty,f,g0,a,lp,dt=0)=>{const x=ac.createOscillator(),q=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=lp;x.type=ty;x.frequency.value=f;x.detune.value=dt;q.gain.setValueAtTime(0,w);q.gain.linearRampToValueAtTime(g0,w+a);q.gain.setValueAtTime(g0,w+Math.max(a,d-.08));q.gain.linearRampToValueAtTime(0,w+d+.12);x.connect(l);l.connect(q);q.connect(o);x.start(w);x.stop(w+d+.2)},
 nz=(f,g0,dd)=>{const x=ac.createBufferSource(),q=ac.createGain(),l=ac.createBiquadFilter();x.buffer=nzb;l.type='highpass';l.frequency.value=f;q.gain.setValueAtTime(g0,w);q.gain.exponentialRampToValueAtTime(.001,w+dd);x.connect(l);l.connect(q);q.connect(o);x.start(w,Math.random()*.5,dd+.05)};
 const f=hz(n);v*=.42;
 if(i==='bell'){osc('sine',f,v,d*1.7);osc('sine',f*4,v*.22,d*.5);osc('triangle',f*2,v*.12,d)}
 else if(i==='pl'){osc('triangle',f,v,d+.25);osc('sine',f*2,v*.25,d*.5)}
 else if(i==='bs'){osc('triangle',f,v*1.3,d+.22);osc('sine',f/2,v*.6,d+.15)}
 else if(i==='gong'){[1,2.01,2.76,4.1].forEach((r,k)=>osc('sine',f*r,v/(k+1),d*(1.3-.2*k)))}
 else if(i==='pad'){sus('sawtooth',f,v*.32,1,500);sus('sawtooth',f*2,v*.2,1.2,700,7)}
 else if(i==='st'){sus('sawtooth',f,v*.5,.05,2300,-5);sus('sawtooth',f,v*.5,.06,2300,6)}
 else if(i==='br'){sus('sawtooth',f,v*.7,.03,1500);sus('square',f,v*.2,.03,1100,4)}
 else if(i==='tr'){for(let k=0;k<d*9;k++)osc('sawtooth',f,v*.35,.12,.01).gain;const _=0}
 else if(i==='lead'){sus('square',f,v*.4,.015,1900);sus('sawtooth',f,v*.4,.015,2400,8)}
 else if(i==='kick'){const x=ac.createOscillator(),q=ac.createGain();x.frequency.setValueAtTime(150,w);x.frequency.exponentialRampToValueAtTime(42,w+.13);q.gain.setValueAtTime(v*1.7,w);q.gain.exponentialRampToValueAtTime(.001,w+.24);x.connect(q);q.connect(o);x.start(w);x.stop(w+.27)}
 else if(i==='knock'){osc('triangle',f*2,v*1.6,.09,.002);osc('sine',f,v*1.8,.16,.002);nz(900,v*.5,.03)}else if(i==='crash'){nz(300,v*2,1.1);nz(1800,v*1.2,.5)}
 else if(i==='sn')nz(1500,v*.8,.11);else if(i==='hat')nz(6000,v*.5,.05)}
let nzb;
function audioOn(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();nzb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nzb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}ac.resume()}catch(e){ac=null}cue()}
function cue(){hush();if(!ac)return;if(bus){const b=bus;b.gain.setTargetAtTime(0,ac.currentTime,.04);setTimeout(()=>b.disconnect(),400)}bus=ac.createGain();bus.gain.value=.8;const c=ac.createDynamicsCompressor();bus.connect(c);c.connect(ac.destination);ei=evs.findIndex(e=>e[0]>=t);if(ei<0)ei=evs.length}
function pump(){if(!ac||!playing||!sound)return;while(ei<evs.length&&evs[ei][0]<t+.2){const e=evs[ei++];if(e[0]>=t-.1)note(e,ac.currentTime+Math.max(.01,e[0]-t))}}

