/* ---------- шейдеры ---------- */
let roof,aud,wings,P1,PS,PB,PL,PP,sets,setsFloor,ledTex,shTex,shFB,beam,quadG,flake,mark,SHN;
const LP=[0,10,9],LVP=mul(ortho(8.5,8,2,26),look(LP,[0,0,-3.4]));
function setup(){
 P1=prog(`in vec3 aP;in vec3 aN;in vec4 aC;in vec4 aM;uniform mat4 M,VP,LVP;out vec3 w,n;out vec4 c,l,mt;void main(){vec4 p=M*vec4(aP,1.);w=p.xyz;n=mat3(M)*aN;c=aC;mt=aM;l=LVP*p;gl_Position=VP*p;}`,
 `in vec3 w,n;in vec4 c,l,mt;uniform vec3 col,eye,amb,key,scr;uniform float em,flr,mir;uniform vec3 sP[6],sT[6],sC[6];uniform highp sampler2DShadow sh;uniform sampler2D led;out vec4 o;
 vec3 N,V,al,F0;float rg,a2;
 float shade(){vec3 q=l.xyz/l.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(sh,vec3(q.xy+vec2(i,j)*.0008,q.z-.0016));return s/9.;}
 vec3 li(vec3 L,vec3 I){float nl=dot(N,L);if(nl<=0.)return vec3(0);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),lh=max(dot(L,H),.1),d=nh*nh*(a2-1.)+1.;return I*nl*(al+F0*min(a2/(d*d*max(.1,lh*lh)*(rg*4.+2.)),7.));}
 vec3 env(vec3 R){float s=mix(.07,.7,rg);vec3 e=mix(vec3(.13,.125,.12),vec3(.62,.6,.57),smoothstep(-s,s,R.y+.05));e*=.75+.5*smoothstep(-.3-s,.3+s,sin(atan(R.x,R.z)*4.+.6));
  float p=mix(90.,5.,rg);e+=vec3(1.5,1.45,1.35)*pow(max(dot(R,vec3(.62,.62,.48)),0.),p)+vec3(1.1,1.2,1.4)*pow(max(dot(R,vec3(-.7,.5,.51)),0.),p)+vec3(.9)*pow(max(dot(R,vec3(0.,.97,-.24)),0.),p*.6);return e;}
 vec3 ledAt(vec3 R,float lod){if(R.z>=0.)return vec3(0);float t=(-9.28-w.z)/R.z;vec3 h=w+R*t;vec2 u=vec2(h.x/8.+.5,1.-(h.y-1.45)/3.2);float s=.03+lod*.03,e=smoothstep(-s,s,u.x)*smoothstep(1.+s,1.-s,u.x)*smoothstep(-s,s,u.y)*smoothstep(1.+s,1.-s,u.y);return e>0.?pow(textureLod(led,clamp(u,.01,.99),lod).rgb,vec3(2.2))*e:vec3(0);}
 void main(){N=normalize(n);V=normalize(eye-w);if(dot(N,V)<0.)N=-N;if(mir>.5&&w.y>0.)discard;
 vec3 b=col*c.rgb;float me=mt.x,ao=mt.z;rg=clamp(mt.y,.12,1.);a2=rg*rg*rg*rg;a2=max(a2,.0012);F0=mix(vec3(.04),b,me);al=b*(1.-me);float k=shade(),nv=max(dot(N,V),0.);
 vec3 x=al*amb*(.62+.38*N.y)*ao;vec3 L=normalize(vec3(0,10,9)-vec3(0,0,-3.4));x+=li(L,key*k)*mix(1.,ao,.5);
 for(int i=0;i<6;i++){vec3 r=sP[i]-w,D=normalize(sP[i]-sT[i]);float q=length(r);r/=q;float a=smoothstep(.985,.9972,dot(r,D))*(.4+.6*k);if(a>0.)x+=li(r,sC[i]*a)*mix(1.,ao,.6);}
 vec3 r=vec3(clamp(w.x,-3.4,3.4),clamp(w.y,1.6,4.4),-9.28)-w;float q=length(r);r/=q;x+=al*scr*max(dot(N,r)*.8+.2,0.)*ao*3.4/(2.+q*q*.22);
 float hall=smoothstep(5.6,7.,abs(w.x))+smoothstep(-7.4,-8.2,w.z)+smoothstep(.6,2.2,w.z);if(flr<.5)x*=1.-.42*min(hall,1.);
 vec3 R=reflect(-V,N),F=F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-nv,5.);
 if(flr<.5){x+=F*(env(R)*(amb*2.3+key*.36)+ledAt(R,1.5+rg*7.)*.9)*mix(1.,ao,.85);}
 x+=b*(em+c.a)*1.35;float alp=1.;
 if(flr>.5){float f=pow(1.-max(V.y,0.),3.);x+=ledAt(reflect(-V,vec3(0,1,0)),2.5)*(.1+.55*f);alp=mix(.93,.62,f);}
 x=pow(1.-exp(-x*1.35),vec3(1./2.2));x=mix(x,x*x*(3.-2.*x),.42);float lm=dot(x,vec3(.3,.59,.11));x=max(mix(vec3(lm),x,1.14),0.);o=vec4(x,alp);if(mir>.5)o.rgb*=.9;}`);
 PS=prog(`in vec3 aP;uniform mat4 M,VP;void main(){gl_Position=VP*M*vec4(aP,1.);}`,`void main(){}`);
 PL=prog(`in vec3 aP;in vec3 aN;uniform mat4 VP;out vec2 u;void main(){u=aN.xy;gl_Position=VP*vec4(aP,1.);}`,`in vec2 u;uniform sampler2D led;out vec4 o;void main(){vec3 c=texture(led,u).rgb;vec2 g=abs(fract(u*vec2(20.,8.))-.5);c*=1.-.1*smoothstep(.485,.5,max(g.x,g.y));o=vec4(c,1);}`);
 PB=prog(`in vec3 aP;in vec3 aN;uniform mat4 M,VP;out vec3 w,n;out float v;void main(){vec4 p=M*vec4(aP,1.);w=p.xyz;n=mat3(M)*aN;v=-aP.y;gl_Position=VP*p;}`,`in vec3 w,n;in float v;uniform vec3 col,eye;out vec4 o;void main(){vec3 N=normalize(vec3(n.x,0,n.z));float f=abs(dot(N,normalize(eye-w)));o=vec4(col*pow(1.-v,1.4)*f*f*.12,1);}`);
 PP=prog(`in vec3 aP;uniform mat4 VP;uniform float t,pr,cf;out vec3 c;void main(){vec3 p=aP;float s=fract(aP.x*7.3+aP.z*3.1);p.y=mod(aP.y-t*(.35+.35*s),6.);p.x+=.25*sin(t*.8+s*20.);gl_Position=VP*vec4(p,1);gl_PointSize=pr*(cf>.5?70.:46.)*(.5+s)/gl_Position.w;c=cf>.5?(.5+.5*cos(6.28*(s+vec3(0,.33,.67)))):vec3(1);}`,`in vec3 c;uniform float a;out vec4 o;void main(){float d=length(gl_PointCoord-.5);o=vec4(c*a*smoothstep(.5,.1,d),1);}`);
 // зал: колонны, белая сцена с экраном, фермы, стулья. Размеры условные
 const q=rnd(17),S0=new Geo(),S1=new Geo(),AU=new Geo(),blk=[.02,.02,.024,0],wht=[.8,.8,.8,0],bei=[.46,.39,.28,0],red=[.55,.025,.05,0],stl=[.35,.36,.4,0],crm=[.66,.63,.57,0];
 S0.grid(1,1,(u,v)=>[[mix(-17,17,u),mix(0,12,v),-14],[0,0,1]],bei);for(const s of[-1,1])S0.grid(1,1,(u,v)=>[[s*17,mix(0,12,v),mix(-14,12,s>0?1-u:u)],[-s,0,0]],bei);
 for(let i=0;i<7;i++){const x=-15.3+i*5.1;S0.box(1.5,12,.5,.03,wht,[x,6,-13.9]);if(i<6){S0.box(2.5,2.3,.12,.01,[.7,.82,1,1.1],[x+2.55,9.6,-13.92]);for(let k=-1;k<=1;k++)S0.box(.07,2.3,.2,.01,wht,[x+2.55+k*.62,9.6,-13.85]);S0.box(2.5,.07,.2,.01,wht,[x+2.55,9.9,-13.85])}}
 S0.box(34,.5,.7,.05,wht,[0,11.6,-13.7]);S0.box(34,.28,.4,.03,crm,[0,8,-13.75]);for(let i=0;i<56;i++)S0.box(.3,.35,.35,.04,wht,[-16.8+i*.61,7.7,-13.7]);
 for(const[x,z]of[[-8.9,-11.2],[8.9,-11.2],[-13.6,-9],[13.6,-9],[-10.4,-3.4],[10.4,-3.4],[-10.4,3],[10.4,3]])S0.lathe([[1.02,0],[1.02,.22],[.88,.3],[.8,.42],[.76,6],[.7,11.4],[.95,12]],36,wht,[x,0,z]);
 // щиты с картинами
 for(const s of[-1,1])for(const[x,z]of[[6.9,-11.6],[11.4,-10.2]]){S0.box(3.4,2.5,.12,.01,wht,[s*x,1.25,z]);S0.box(3.42,.78,.13,.01,red,[s*x,.4,z+.01]);S0.box(2.7,.06,.02,.005,[.9,.85,.85,0],[s*x,.62,z+.09]);for(let i=0;i<3;i++){const cx=s*x-1.05+i*1.05,h=q();S0.box(.82,1.1,.05,.01,blk,[cx,1.65,z+.09]);S0.grid(3,4,(u,v)=>[[cx-.36+u*.72,1.17+v*.96,z+.121],[0,0,1]],[.12+.3*h,.1+.18*q(),.08+.22*(1-h),0]);S0.ball(.13,.16,.02,[.5,.42,.3,0],[cx+(q()-.5)*.2,1.6,z+.12])}}
 // сцена-подиум и белая стена с экраном
 S0.box(13,.72,2.7,.02,wht,[0,.36,-8.55]);S0.box(13,.05,.06,.01,[.9,.3,.25,.5],[0,.7,-7.19]);S0.box(13.4,5.9,.35,.03,wht,[0,2.95,-9.55]);S0.box(8.3,3.5,.12,.02,blk,[0,3.05,-9.36]);
 for(let i=0;i<4;i++)S0.box(1.5,.09,.32,.01,blk,[6.45,.14+i*.18,-6.1-i*.32]);for(const s of[-1,1])S0.box(.05,.75,1.4,.01,blk,[6.45+s*.78,.37,-6.6]);
 for(const s of[-1,1]){S0.box(.62,.52,.72,.02,blk,[s*7.95,.26,-6.5]);S0.box(.1,2.1,.13,.02,blk,[s*7.95,1.6,-6.55]);for(let i=0;i<9;i++)S0.box(.075,.19,.01,.004,[.07,.07,.08,0],[s*7.95,.72+i*.215,-6.48])}
 // кулисы: прямая штора с каждой стороны
 const W0=new Geo(),vel=[.2,.01,.03,0];for(const s of[-1,1]){const xa=s*WX,xb=s*(WX+3.35),z=-WY;W0.grid(150,6,(u,v)=>{const x=s>0?mix(xa,xb,u):mix(xb,xa,u),f=(x-xa)*s*11.5+.5*Math.sin(x*5),d=.055+.03*(1-v);return[[x,mix(.03,2.62,v),z+d*Math.sin(f)],nrm([-d*11.5*Math.cos(f),.02,1])]},vel);
  W0.box(Math.abs(xb-xa)+.16,.06,.06,.02,stl,[(xa+xb)/2,2.68,z]);for(const x of[xa-s*.05,xb+s*.05]){W0.box(.06,2.7,.06,.02,stl,[x,1.35,z-.05]);W0.box(.5,.03,.6,.01,blk,[x,.02,z-.1])}}
 wings=W0.done();
 for(const x of[-5.6,-4.7,4.7,5.6]){S0.box(.34,.12,.3,.03,blk,[x,.78,-8.9]);S0.box(.2,.3,.16,.05,blk,[x,1.02,-8.9]);S0.lathe([[0,-.1],[.1,-.1],[.1,.1],[0,.12]],16,[.5,.6,1,1.2],[x,1.05,-8.82])}
 for(const[x,h,c]of[[-6,1.5,[.9,.3,.02,0]],[6,1.3,[.02,.28,.62,0]]]){S0.lathe([[.25,0],[.27,.04],[.2,.08],[.03,.12],[.03,h]],16,stl,[x,.72,-7.75]);S0.ball(.2,.24,.2,c,[x,.72+h+.2,-7.75])}
 // фермы со светом
 for(const z of[-2.2,-6.2]){for(const[dy,dz]of[[0,-.16],[0,.16],[.28,0]])S1.box(12.6,.045,.045,.02,stl,[0,5.45+dy,z+dz]);for(let i=0;i<26;i++){const x=-6.2+i*.495;S1.box(.028,.33,.028,.01,stl,[x,5.58,z+(i%2?.08:-.08)]);S1.box(.028,.028,.34,.01,stl,[x,5.45,z])}for(const s of[-1,1])S1.box(.02,6,.02,.005,stl,[s*4.6,8.6,z]);
  for(let i=0;i<6;i++){const x=-5+i*2;S1.lathe([[.1,-.2],[.13,-.2],[.1,.12],[0,.14]],14,blk,[x,5.2,z]);S1.lathe([[0,-.19],[.105,-.19]],14,[1,.95,.85,1.4],[x,5.2,z])}}
 // стулья и зрители
 for(let r=0;r<4;r++)for(let i=0;i<15;i++){const x=(i-7)*.78+(q()-.5)*.08,z=3.1+r*1.05;if(Math.abs(x)<.4&&r<3)continue;const ch=[.03,.03,.034,0];AU.box(.46,.035,.44,.015,ch,[x,.45,z]);AU.box(.46,.42,.035,.015,ch,[x,.75,z+.24]);for(const a of[-1,1])for(const b of[-1,1])AU.box(.022,.45,.022,.008,[.3,.3,.32,0],[x+a*.2,.225,z+b*.19]);
  if(q()<.26)continue;const kid=q()<.55,k=kid?.76:1,h=q(),cl0=[[.5,.12,.1],[.08,.2,.42],[.07,.3,.22],[.55,.5,.44],[.09,.09,.11],[.6,.33,.06],[.32,.14,.36]][q()*7|0],hr=[[.03,.02,.015],[.14,.07,.03],[.3,.19,.08],[.05,.045,.045]][q()*4|0],Y=.47,dx=(q()-.5)*.05;AU.ball(.19*k,.29*k,.13*k,[...cl0,0],[x+dx,Y+.27*k,z+.07]);AU.ball(.092*k+.012,.115*k+.012,.1*k+.012,[...hr,0],[x+dx,Y+.7*k,z+.05]);AU.ball(.082*k,.1*k,.085*k,[.55,.36,.27,0],[x+dx,Y+.67*k,z+.015]);for(const s of[-1,1]){AU.box(.13*k,.13*k,.42*k,.05,[.05,.06,.1,0],[x+dx+s*.1*k,Y+.05,z-.17*k]);AU.box(.1*k,.42*k,.1*k,.04,[.05,.06,.1,0],[x+dx+s*.1*k,Y-.2*k,z-.36*k]);AU.ball(.055*k,.2*k,.06*k,[...cl0,0],[x+dx+s*.2*k,Y+.26*k,z+.02])}}
 sets=S0.done();roof=S1.done();aud=AU.done();setsFloor=new Geo().grid(1,1,(u,v)=>[[mix(-17,17,u),0,mix(12,-14,v)],[0,1,0]],[.2,.205,.2,0]).done();
 quadG=new Geo().grid(1,1,(u,v)=>[[mix(-4,4,u),mix(1.45,4.65,v),-9.28],[u,1-v,0]]).done();
 beam=new Geo().lathe([[.5,-1],[.012,0]],28).done();
 mark=new Geo().grid(48,1,(u,v)=>{const a=-u*TAU,r=mix(.96,1,v);return[[Math.cos(a)*r,0,Math.sin(a)*r],[0,1,0]]}).done();
 const f=new Geo();for(let i=0;i<420;i++)f.v.push(q()*10-5,q()*6,-q()*7,0,0,0,0,0,0,0);f.i=f.v.filter((_,i)=>i%10===0).map((_,i)=>i);flake=f.done();
 ledTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,ledTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 SHN=innerWidth<700?1024:2048;shTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SHN,SHN);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
 shFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shTex,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
const tri=o=>{gl.bindVertexArray(o.a);gl.drawElements(gl.TRIANGLES,o.n,gl.UNSIGNED_INT,0)};

