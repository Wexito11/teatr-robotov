/* ---------- матрицы ---------- */
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
const T=(m,x,y,z)=>{const o=m.slice();for(let r=0;r<4;r++)o[12+r]=m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r];return o};
const SCL=(m,x,y=x,z=x)=>{const o=m.slice();for(let r=0;r<4;r++){o[r]*=x;o[4+r]*=y;o[8+r]*=z}return o};
const RX=(m,a)=>{const c=Math.cos(a),s=Math.sin(a),o=m.slice();for(let r=0;r<4;r++){o[4+r]=m[4+r]*c+m[8+r]*s;o[8+r]=m[8+r]*c-m[4+r]*s}return o};
const RY=(m,a)=>{const c=Math.cos(a),s=Math.sin(a),o=m.slice();for(let r=0;r<4;r++){o[r]=m[r]*c-m[8+r]*s;o[8+r]=m[8+r]*c+m[r]*s}return o};
const RZ=(m,a)=>{const c=Math.cos(a),s=Math.sin(a),o=m.slice();for(let r=0;r<4;r++){o[r]=m[r]*c+m[4+r]*s;o[4+r]=m[4+r]*c-m[r]*s}return o};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(e,c,u=[0,1,0]){const z=nrm(sub(e,c)),x=nrm(crs(u,z)),y=crs(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
const persp=(f,a,n,q)=>{const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(q+n)/(n-q),-1,0,0,2*q*n/(n-q),0]};
const ortho=(w,h,n,f)=>[1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1];

/* ---------- WebGL ---------- */
const cv=$('gl'),gl=cv.getContext('webgl2',{antialias:true,alpha:false});
if(!gl){$('go').remove();$('sub').lastElementChild.textContent='В этом браузере не включён WebGL 2. Откройте страницу в свежей версии Chrome, Edge, Firefox или Safari.'}
const HEAD='#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n';
function prog(v,f){const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(k);gl.shaderSource(o,HEAD+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
 ['aP','aN','aC','aM'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}

/* геометрия: P позиции, N нормали, C цвет вершины (a = свечение) */
class Geo{constructor(){this.v=[];this.i=[]}
 grid(nu,nv,f,c=[1,1,1,0]){const b=this.v.length/10;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const[p,n]=f(i/nu,j/nv,i,j);this.v.push(...p,...n,...c)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*(nu+1)+i;this.i.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}return this}
 box(w,h,d,r=.02,c,o=[0,0,0]){const H=[w/2,h/2,d/2];r=Math.min(r,...H);const g=s=>[-s,-s+r*.35,-s+r,s-r,s-r*.35,s];
  for(let ax=0;ax<3;ax++)for(const sg of[-1,1]){const U=(ax+1)%3,V=(ax+2)%3,gu=g(H[U]),gv=g(H[V]);
   this.grid(5,5,(_,__,i,j)=>{const p=[0,0,0];p[ax]=sg*H[ax];p[U]=gu[sg>0?i:5-i];p[V]=gv[j];const q=p.map((x,k)=>cl(x,-(H[k]-r),H[k]-r)),n=nrm(sub(p,q));return[q.map((x,k)=>x+n[k]*r+o[k]),n]},c)}return this}
 lathe(pr,seg=20,c,o=[0,0,0]){ // pr: [радиус, y] снизу вверх
  for(let k=0;k<pr.length-1;k++){const[a,y0]=pr[k],[b,y1]=pr[k+1],l=Math.hypot(b-a,y1-y0)||1,ny=(a-b)/l,nr=(y1-y0)/l;
   this.grid(seg,1,(u,v)=>{const t=-u*TAU,r=mix(a,b,v);return[[Math.cos(t)*r+o[0],mix(y0,y1,v)+o[1],Math.sin(t)*r+o[2]],[Math.cos(t)*nr,ny,Math.sin(t)*nr]]},c)}return this}
 ball(rx,ry=rx,rz=rx,c,o=[0,0,0]){return this.grid(18,12,(u,v)=>{const t=-u*TAU,f=(v-.5)*Math.PI,n=[Math.cos(f)*Math.cos(t),Math.sin(f),Math.cos(f)*Math.sin(t)];return[[n[0]*rx+o[0],n[1]*ry+o[1],n[2]*rz+o[2]],nrm([n[0]/rx,n[1]/ry,n[2]/rz])]},c)}
 done(){const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),gl.STATIC_DRAW);
  [[3,0],[3,12],[4,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i),gl.STATIC_DRAW);return{a,n:this.i.length}}}
const mk1=f=>{const q=new Geo();return(f(q)||q).done()};
const memo={},geo=(k,f)=>memo[k]||(memo[k]=mk1(f));
const cap=(r,l)=>geo('cap'+r+'_'+l,g=>g.lathe([[0,-l-r],[r*.7,-l-r*.7],[r,-l],[r,0],[r*.7,r*.7],[0,r]],16));
const rbox=(w,h,d,r)=>geo('b'+[w,h,d,r],g=>g.box(w,h,d,r));
const ball=(x,y,z)=>geo('s'+[x,y,z],g=>g.ball(x,y,z));
const lat=(k,p,s)=>geo('l'+k,g=>g.lathe(p,s));

