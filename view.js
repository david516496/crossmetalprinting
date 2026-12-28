// The live 3D views: the hero gripper (steel or see-through) and the print, clipped at the current layer.
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const VS=`attribute vec3 p,n;uniform mat4 M,P;uniform vec3 O;uniform float K,F;varying vec3 N,W,L;
void main(){vec3 q=p*K+O;vec3 m=n;if(F>.5){q=vec3(q.x,-q.y,-q.z);m=vec3(m.x,-m.y,-m.z);}L=q;N=mat3(M)*m;vec4 w=M*vec4(q,1.);W=w.xyz;gl_Position=P*w;}`;
// lights stay still while the part turns: one overhead softbox, two side strips
const FS=`precision highp float;varying vec3 N,W,L;uniform vec3 C,cam,spot;uniform float metal,x,clip,mode,A;
float bx(float a,float b,float v){return smoothstep(a,b,v);}
vec3 env(vec3 d){vec3 o=vec3(.05,.053,.06)+.10*max(d.z,0.)*vec3(.95,1.,1.06);
if(d.z>.02){vec2 q=d.xy/d.z;o+=vec3(1.,.98,.95)*2.2*bx(1.9,.5,abs(q.x+.1))*bx(1.5,.3,abs(q.y+.5));}
float a=atan(d.x,-d.y),h=bx(-.35,.25,d.z)*bx(1.,.55,d.z);o+=vec3(1.,.94,.88)*2.0*bx(.75,.1,abs(a-1.35))*h;o+=vec3(.72,.85,1.)*1.5*bx(.85,.12,abs(a+1.3))*h;o+=.32*bx(1.1,.1,abs(a))*bx(-.3,.2,d.z)*bx(.9,.3,d.z);return o;}
void main(){vec3 V=normalize(-W),n=normalize(N);
if(L.z>clip)discard;
if(mode>.5&&!gl_FrontFacing){vec3 e=cam,q=e+(L-e)*((clip-e.z)/(L.z-e.z));float d=length(q-spot);vec3 c=vec3(.40,.41,.43)+vec3(1.,.30,.08)*(2.2*exp(-d*d/16.)+.55*exp(-d*d/260.));c+=vec3(1.,.9,.7)*2.*exp(-d*d/2.2);gl_FragColor=vec4(pow(c/(c+.55)*1.35,vec3(.4545)),1.);return;}
if(dot(n,V)<0.)n=-n;vec3 vn=vec3(n.x,-n.z,n.y),vd=vec3(-V.x,V.z,-V.y);
float nv=max(dot(n,V),0.),f=pow(1.-nv,4.);vec3 r=reflect(vd,vn);vec3 df=env(vn)*.35+.05;vec3 c;
if(mode<-.5){c=C*(.55+.75*nv);gl_FragColor=vec4(pow(c,vec3(.4545)),A);return;}
if(metal>.5)c=C*(env(r)*.72+df*.45)+f*env(r)*.35;else c=C*(df*1.15+.05)+env(r)*(.02+.22*f);
if(mode>.5){float g=clip-L.z;c+=vec3(1.,.28,.06)*(.9*exp(-g/.7)*exp(-length(L.xy-spot.xy)/16.)+.10*exp(-g/3.));}
c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));
float a=mix(1.,metal>.5?.05+.75*pow(1.-nv,2.2):.35+.5*f,x);gl_FragColor=vec4(c,a*A);}`;
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=b[i*4+k]*a[k*4+j];return o};
const View=(cv,D,o)=>{
 const g=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});if(!g)return null;
 const pr=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw g.getShaderInfoLog(h);g.attachShader(pr,h)}
 g.bindAttribLocation(pr,0,'p');g.bindAttribLocation(pr,1,'n');g.linkProgram(pr);g.useProgram(pr);
 const U={};for(const n of['M','P','O','K','F','C','cam','spot','metal','x','clip','mode','A'])U[n]=g.getUniformLocation(pr,n);
 const B={};for(const k in D.g){const b=D.g[k],mk=(t,d)=>{const q=g.createBuffer();g.bindBuffer(t,q);g.bufferData(t,d,g.STATIC_DRAW);return q};B[k]={p:mk(g.ARRAY_BUFFER,b.p),n:mk(g.ARRAY_BUFFER,b.n),i:mk(g.ELEMENT_ARRAY_BUFFER,b.i),c:b.i.length}}
 g.enableVertexAttribArray(0);g.enableVertexAttribArray(1);
 const S={yaw:o.yaw,pitch:o.pitch,x:0,to:0,clip:1e3,vis:true,drag:null,v:0};let last=0,ask=0;
 const put=(k,col,metal,off=[0,0,0],K=D.scale)=>{const b=B[k];g.bindBuffer(g.ARRAY_BUFFER,b.p);g.vertexAttribPointer(0,3,b.f?g.FLOAT:g.SHORT,false,0,0);g.bindBuffer(g.ARRAY_BUFFER,b.n);g.vertexAttribPointer(1,3,g.BYTE,true,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);g.uniform3fv(U.C,col);g.uniform1f(U.metal,metal);g.uniform3fv(U.O,off);g.uniform1f(U.K,K);g.drawElements(g.TRIANGLES,b.c,g.UNSIGNED_SHORT,0)};
 const draw=t=>{ask=0;const dt=Math.min(50,t-last)/1000;last=t;
  const r=Math.min(devicePixelRatio||1,2),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(!w||!h)return;if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
  if(!S.drag&&!calm)S.yaw+=dt*(o.spin+S.v),S.v*=.94;
  if(calm)S.x=S.to;else S.x+=(S.to-S.x)*Math.min(1,dt*6);if(Math.abs(S.to-S.x)<.004)S.x=S.to;
  g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  const asp=w/h,L=o.place(asp,cv.clientWidth,cv.clientHeight),dist=420,fl=L.zoom*dist/60,cy=Math.cos(S.yaw),sy=Math.sin(S.yaw),cp=Math.cos(S.pitch),sp=Math.sin(S.pitch);
  // part z is up; the view looks along -z
  const M=new Float32Array([cy,sy*sp,-sy*cp,0,-sy,cy*sp,-cy*cp,0,0,cp,sp,0,0,0,-dist,1]);
  const n=200,f=640,P=new Float32Array([fl/asp,0,0,0,0,fl,0,0,-L.x,-L.y,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0]);
  g.uniformMatrix4fv(U.M,false,M);g.uniformMatrix4fv(U.P,false,P);g.uniform1f(U.F,o.flip?1:0);g.uniform1f(U.A,1);
  g.uniform3f(U.cam,-sy*cp*dist,-cy*cp*dist,sp*dist);g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.depthMask(true);g.uniform1f(U.clip,1e3);g.uniform1f(U.mode,0);g.uniform1f(U.x,0);
  const st=[.80,.81,.83];
  if(o.flip){const a=t/1000,c=S.clip,z=38-c;let sx,sz;
   // the laser visits what is solid at this height: the flange, the head, then each arm in turn
   if(z>50){const R=z>69?28:z>57?16:9;sx=R*Math.cos(a*2.3)*Math.cos(a*.41);sz=R*Math.sin(a*2.3)}
   else{const T=[[-4,33.8,36.5],[14,33.5,34.5],[25,29.5,28.5],[35,22,20.5],[45,14,12.5],[51,8,4.5]];let i=0;while(i<4&&z>T[i+1][0])i++;const u=(z-T[i][0])/(T[i+1][0]-T[i][0]),R=T[i][1]+(T[i+1][1]-T[i][1])*u,q=(T[i][2]+(T[i+1][2]-T[i][2])*u+45*(calm?6:Math.floor(a*1.4)%8))*Math.PI/180;sx=R*Math.cos(q)+2.4*Math.sin(a*31);sz=-R*Math.sin(q)+2.4*Math.cos(a*11)}
   g.uniform1f(U.F,0);put('plate',[.20,.205,.22],1,[0,0,0],1);g.uniform1f(U.F,1);g.uniform1f(U.clip,c);g.uniform1f(U.mode,1);g.uniform3f(U.spot,sx,sz,c);put('steel',st,1);put('air',st,1);
   if(c<37.5){g.uniform1f(U.mode,-1);g.uniform1f(U.F,0);g.uniform1f(U.clip,1e3);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);g.uniform1f(U.A,.8);put('beam',[1.1,.2,.05],0,[sx,sz,c],.25)}
  }else{
   if(S.x>.001){g.uniform1f(U.mode,-1);put('air',[.10,1.0,1.45],0);g.uniform1f(U.mode,0);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);g.uniform1f(U.x,S.x);g.depthMask(false)}
   const all=()=>{put('steel',st,1);put('metal',[.62,.63,.66],1);put('brass',[.80,.58,.26],1);for(const c of D.cups)put('cup',[.86,.15,.03],0,c)};
   if(S.x>.001){g.enable(g.CULL_FACE);g.cullFace(g.FRONT);all();g.cullFace(g.BACK);all();g.disable(g.CULL_FACE)}else all();
  }
  if(S.vis&&(!calm||S.x!=S.to))go()};
 const go=()=>{if(!ask)ask=requestAnimationFrame(draw)};
 cv.addEventListener('pointerdown',e=>{S.drag=[e.clientX,e.clientY];S.v=0;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(!S.drag)return;const dx=e.clientX-S.drag[0];S.yaw+=dx*.009;S.v=dx*.28;if(e.pointerType=='mouse')S.pitch=Math.max(-.35,Math.min(1.1,S.pitch+(e.clientY-S.drag[1])*.006));S.drag=[e.clientX,e.clientY];go()});
 for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>{S.drag=null;S.v=Math.max(-3,Math.min(3,S.v));go()});
 const seen=new IntersectionObserver(e=>{S.vis=e[0].isIntersecting;if(S.vis){last=performance.now();go()}});seen.observe(cv);
 const size=new ResizeObserver(go);size.observe(cv);go();return{S,go}};
const N=1905,lay=()=>{const v=+$('prog').value/100;$('lay').textContent=`Layer ${Math.round(v*N).toLocaleString('en-US')}, ${(v*3).toFixed(2)} in`};lay();$('prog').addEventListener('input',lay);
fetch('octopus.json').then(r=>r.json()).then(j=>{
 const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,D={scale:j.scale,cups:j.cups,g:{}};
 for(const k in j.groups){const q=j.groups[k];D.g[k]={p:new Int16Array(b(q.p)),n:new Int8Array(b(q.n)),i:new Uint16Array(b(q.i))}}
 // build plate and laser beam, as small boxes in whole millimeters
 const box=(x,y,z0,z1)=>{const p=[],n=[],i=[];for(let a=0;a<3;a++)for(const s of[-1,1]){const o=p.length/3;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[a]=s;q[(a+1)%3]=u;q[(a+2)%3]=v;p.push(q[0]*x,q[1]*y,q[2]>0?z1:z0);const m=[0,0,0];m[a]=127*s;n.push(...m)}i.push(o,o+1,o+2,o,o+2,o+3)}return{p:new Int16Array(p),n:new Int8Array(n),i:new Uint16Array(i)}};
 D.g.plate=box(50,50,-46,-38);D.g.beam=box(1,1,0,900);
 const h=View($('gl1'),D,{yaw:.5,pitch:.16,spin:.22,place:(a,w,hh)=>w>760?{zoom:.80,x:Math.min(.46,.62-.25/a),y:.0}:{zoom:318/hh,x:0,y:-1+2*(296/hh)}});
 if(!h)return;document.documentElement.classList.add('gl');
 document.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{h.S.to=+e.dataset.x;document.querySelectorAll('[data-x]').forEach(q=>q.setAttribute('aria-pressed',q==e));h.go()});
 const c=View($('gl2'),D,{yaw:.7,pitch:.42,spin:.16,flip:true,place:a=>({zoom:Math.min(.74,.74*a),x:0,y:-.02})});
 if(c){const set=()=>{c.S.clip=-38.1+76.4*$('prog').value/100;c.go()};set();$('prog').addEventListener('input',set)}
}).catch(e=>console.log('3D view unavailable',e));
}
