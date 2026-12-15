import{c as ie,d as W,e as se,f as ce}from"./c-DPNQPTTK.js";var C=(o,s=0,_=1)=>Math.min(_,Math.max(s,o)),ue=.11,de=`#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uBend;
uniform float uDist;
uniform float uReveal;
out vec2 vUv;
out float vBack;
void main() {
  vec2 p = uCenter + aPos * uSize + vec2(0.0, (1.0 - uReveal) * uSize.y * 0.22);
  float nx = p.x / (uView.x * 0.5);
  float g = exp(-pow(nx / 0.5, 2.0));
  float z = uBend * uDist * (0.2 * g - 0.1);
  float s = uDist / (uDist - z);
  gl_Position = vec4(p.x * s / (uView.x * 0.5), -p.y * s / (uView.y * 0.5), 0.0, 1.0);
  vUv = aPos + 0.5;
  vBack = clamp(-z / (uDist * 0.2), 0.0, 1.0);
}`,fe=`#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform float uRadius;
uniform float uPhotoAspect;
uniform float uPar;
uniform float uSplit;
uniform float uReveal;
uniform float uHay;
in vec2 vUv;
in float vBack;
out vec4 o;
void main() {
  float edge = 1.0 - uReveal * 1.12;
  float shown = smoothstep(edge - 0.06, edge + 0.06, vUv.y);
  if (shown <= 0.0) discard;
  vec2 px = vUv * uSize;
  vec2 hs = uSize * 0.5;
  vec2 q = abs(px - hs) - hs + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  if (inside <= 0.0) discard;
  // la foto llena el marco con un poco de margen para que pueda derivar dentro (paralaje)
  float rect = uSize.x / uSize.y;
  vec2 fit = rect > uPhotoAspect ? vec2(1.0, uPhotoAspect / rect) : vec2(rect / uPhotoAspect, 1.0);
  fit /= 1.18;
  vec2 puv = (vUv - 0.5) * fit + 0.5 + vec2(uPar * (1.0 - fit.x) * 0.5, 0.0);
  vec2 sp = vec2(uSplit * 1.4, 0.0);
  vec3 photo = vec3(texture(uPhoto, puv + sp).r, texture(uPhoto, puv).g, texture(uPhoto, puv - sp).b);
  // mientras la imagen no ha llegado, el panel es del azul de la tarjeta
  photo = mix(vec3(0.05, 0.08, 0.15), photo, uHay);
  vec4 col = vec4(photo, 1.0);
  col.rgb *= 1.0 - vBack * 0.35;
  o = col * inside * shown;
}`;function ve(o,s){if(!o||!s.length)return!1;let _=matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches,F=matchMedia("(prefers-reduced-motion: reduce)").matches;if(document.documentElement.classList.contains("ligero")||window.__glSoftV||!_||F)return!1;let i=document.createElement("canvas"),e=i.getContext("webgl2",{premultipliedAlpha:!0,antialias:!0,alpha:!0});if(!e)return!1;o.classList.add("arc"),o.innerHTML="",i.className="arc-cv",i.setAttribute("aria-hidden","true"),o.append(i);let f=document.createElement("ul");f.className="sr-only",f.innerHTML=s.map(t=>`<li>${t.alt.replace(/[<&]/g,"")}</li>`).join(""),o.append(f);let U=s.length,I=(t,n)=>{let a=e.createShader(t);return e.shaderSource(a,n),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS)||console.warn("arco:",e.getShaderInfoLog(a)),a},p=e.createProgram();e.attachShader(p,I(e.VERTEX_SHADER,de)),e.attachShader(p,I(e.FRAGMENT_SHADER,fe)),e.linkProgram(p);let v=48,E=6,x=[];for(let t=0;t<=E;t++)for(let n=0;n<=v;n++)x.push(n/v-.5,t/E-.5);let g=[];for(let t=0;t<E;t++)for(let n=0;n<v;n++){let a=t*(v+1)+n;g.push(a,a+1,a+v+1,a+1,a+v+2,a+v+1)}let A=e.createVertexArray();e.bindVertexArray(A),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(x),e.STATIC_DRAW);let b=e.getAttribLocation(p,"aPos");e.enableVertexAttribArray(b),e.vertexAttribPointer(b,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(g),e.STATIC_DRAW);let u=t=>e.getUniformLocation(p,t),c={view:u("uView"),center:u("uCenter"),size:u("uSize"),bend:u("uBend"),dist:u("uDist"),split:u("uSplit"),reveal:u("uReveal"),photo:u("uPhoto"),radius:u("uRadius"),aspect:u("uPhotoAspect"),par:u("uPar"),hay:u("uHay")},P=s.map(()=>e.createTexture()),B=s.map(()=>0),R=s.map((t,n)=>{let a=new Image;return a.crossOrigin="anonymous",a.referrerPolicy="no-referrer",a.decoding="async",a.addEventListener("load",()=>{e.bindTexture(e.TEXTURE_2D,P[n]),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),B[n]=1,T()},{once:!0}),a}),j=!1,K=()=>{j||(j=!0,R.forEach((t,n)=>t.src=s[n].img))};ce(o,()=>(K(),Promise.all(R.map(t=>se(t)))));let d=0,z=0,q=1,h=0,O=0,w=0,H=()=>{d=o.clientWidth,z=o.clientHeight;let t=o.currentCSSZoom||1;q=Math.min(2,(devicePixelRatio||1)*t),i.width=Math.max(1,Math.round(d*q)),i.height=Math.max(1,Math.round(z*q)),O=Math.min(z*.8,d*.3),h=O*(4/3),w=Math.max(14,d*.018)},Z=0,V=performance.now(),$=!1,G=!1,D=!1,l={x:0,v:0},S={x:0,v:0},r={off:0,vel:0,down:!1,x:0,t:0,v:0,moved:0,id:-1},Y=1/0,J=t=>{let n=Math.min(.05,(t-V)/1e3);V=t,r.down||(r.off+=(r.vel+ue)*n,r.vel*=Math.exp(-n*2.2));let a=r.off;$||(l.x=a,$=!0);let L=Math.ceil(n/.008);for(let M=0;M<L;M++){let m=n/L;l.v+=(34*(a-l.x)-2*Math.sqrt(34)*.95*l.v)*m,l.x+=l.v*m;let y=Math.min(1.4,Math.abs(l.v)*.55);S.v+=(28*(y-S.x)-2*Math.sqrt(28)*.8*S.v)*m,S.x+=S.v*m}let X=C(l.v*.0022,-.008,.008);e.viewport(0,0,i.width,i.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(p),e.bindVertexArray(A),e.uniform2f(c.view,d,z),e.uniform2f(c.size,h,O),e.uniform1f(c.bend,S.x),e.uniform1f(c.dist,Math.max(900,d*1.1)),e.uniform1f(c.split,X),e.uniform1i(c.photo,0),e.uniform1f(c.radius,14),e.activeTexture(e.TEXTURE0);let k=(performance.now()-Y)/1e3,re=h+w,oe=Math.floor(l.x),ne=Math.ceil((d/2+h)/re)+1;for(let M=oe-ne;M<=oe+ne;M++){let m=(M%U+U)%U,y=(M-l.x)*re;if(Math.abs(y)>d/2+h)continue;let ae=1-(1-C((k-.15-(y+d/2)/d*.45)/1.1))**3;ae<=0||(e.uniform1f(c.reveal,ae),e.uniform1f(c.par,C(y/(d*.5),-1.4,1.4)),e.uniform1f(c.aspect,R[m].naturalWidth?R[m].naturalWidth/R[m].naturalHeight:4/3),e.uniform1f(c.hay,B[m]),e.bindTexture(e.TEXTURE_2D,P[m]),e.uniform2f(c.center,y,0),e.drawElements(e.TRIANGLES,g.length,e.UNSIGNED_SHORT,0))}D?Z=requestAnimationFrame(J):G=!1},T=()=>{G||!D||(G=!0,V=performance.now(),Z=requestAnimationFrame(J))};new IntersectionObserver(([t])=>{D=t.isIntersecting,D&&(K(),Y===1/0&&(H(),Y=performance.now()+120)),T()},{root:W(o),rootMargin:"200px 0px"}).observe(o);let Q=0;new ResizeObserver(()=>{clearTimeout(Q),Q=setTimeout(()=>{H(),T()},80)}).observe(o),H();let N=o.closest(".tira-unica")||document.scrollingElement,ee=N.scrollTop;(N===document.scrollingElement?window:N).addEventListener("scroll",()=>{let t=N.scrollTop,n=t-ee;ee=t,!(!D||r.down)&&(r.vel=0,r.off+=n/Math.max(1,h+w)*.9,T())},{passive:!0}),o.addEventListener("wheel",t=>{let n=t.shiftKey&&!t.deltaX?t.deltaY:t.deltaX;if(Math.abs(n)<=Math.abs(t.shiftKey?0:t.deltaY))return;t.preventDefault();let a=t.deltaMode===1?16:t.deltaMode===2?d:1;r.vel=0,r.off+=n*a/Math.max(1,h+w)*.9,T()},{passive:!1}),o.addEventListener("pointerdown",t=>{t.button===0&&(r.down=!0,r.id=t.pointerId,r.x=t.clientX,r.t=performance.now(),r.v=0,r.vel=0,r.moved=0,o.classList.add("arrastra"),T())}),o.addEventListener("pointermove",t=>{if(!r.down||t.pointerId!==r.id)return;let n=performance.now(),a=o.currentCSSZoom||1,L=(t.clientX-r.x)/a;r.moved+=Math.abs(L),r.moved>6&&!o.hasPointerCapture(t.pointerId)&&o.setPointerCapture(t.pointerId);let X=Math.max(1,h+w);r.off-=L/X;let k=-L/X/Math.max(.008,(n-r.t)/1e3);r.v+=(k-r.v)*.35,r.x=t.clientX,r.t=n});let te=t=>{!r.down||t.pointerId!==r.id||(r.down=!1,r.vel=C(r.v,-6,6),o.classList.remove("arrastra"),T())};return o.addEventListener("pointerup",te),o.addEventListener("pointercancel",te),!0}async function he(o){if(!o||!matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("ligero")||await(window.__glSoftP||!1))return;let s=document.createElement("div");s.className="arc-robot",s.setAttribute("aria-hidden","true");let _=document.createElement("div"),F=document.createElement("canvas");_.append(F),s.append(_),o.append(s);let i=null,e=!1,f=!1,U=async()=>{if(!e){e=!0;try{let{Application:x}=await import("../assets/vendor/spline/runtime.js");i=new x(F),await i.load("assets/vendor/spline/robot.splinecode"),i.setBackgroundColor?.("transparent"),s.classList.add("listo");let g=()=>{f||!i||(i.isStopped&&i.play?.(),i.stop?.())};g(),requestAnimationFrame(()=>requestAnimationFrame(g)),setTimeout(g,500);let A=[],b=performance.now(),u=b+2e3,c=P=>{if(A.push(P-b),b=P,P<u)return requestAnimationFrame(c);A.sort((B,R)=>B-R),f&&!document.hidden&&A[A.length>>1]>60&&(i.stop?.(),s.remove())};requestAnimationFrame(c)}catch{s.remove()}}};addEventListener("ligero",()=>{i?.stop?.(),f=!1,s.remove()},{once:!0});let I=document.documentElement,p=!1,v=()=>(I.dataset.area||"inicio")==="inicio",E=()=>{s.isConnected&&(f=p&&v(),f?i?i.play?.():U():s.classList.contains("listo")&&i?.stop?.())};new MutationObserver(E).observe(I,{attributes:!0,attributeFilter:["data-area"]}),addEventListener("resize",()=>{f&&(f=!1,i?.stop?.())},{passive:!0}),ie(E),new IntersectionObserver(([x])=>{p=x.isIntersecting,E()},{root:W(o),rootMargin:"300px 0px"}).observe(o)}export{ve as a,he as b};
