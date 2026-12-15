import{d as ie,e as W,f as se,g as ce}from"./c-W3NN3WAY.js";var C=(o,i=0,T=1)=>Math.min(T,Math.max(i,o)),ue=.11,de=`#version 300 es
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
}`;function ve(o,i){if(!o||!i.length)return!1;let T=matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches,w=matchMedia("(prefers-reduced-motion: reduce)").matches;if(document.documentElement.classList.contains("ligero")||window.__glSoftV||!T||w)return!1;let s=document.createElement("canvas"),e=s.getContext("webgl2",{premultipliedAlpha:!0,antialias:!0,alpha:!0});if(!e)return!1;o.classList.add("arc"),o.innerHTML="",s.className="arc-cv",s.setAttribute("aria-hidden","true"),o.append(s);let f=document.createElement("ul");f.className="sr-only",f.innerHTML=i.map(t=>`<li>${t.alt.replace(/[<&]/g,"")}</li>`).join(""),o.append(f);let S=i.length,L=(t,n)=>{let a=e.createShader(t);return e.shaderSource(a,n),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS)||console.warn("arco:",e.getShaderInfoLog(a)),a},p=e.createProgram();e.attachShader(p,L(e.VERTEX_SHADER,de)),e.attachShader(p,L(e.FRAGMENT_SHADER,fe)),e.linkProgram(p);let v=48,x=6,g=[];for(let t=0;t<=x;t++)for(let n=0;n<=v;n++)g.push(n/v-.5,t/x-.5);let h=[];for(let t=0;t<x;t++)for(let n=0;n<v;n++){let a=t*(v+1)+n;h.push(a,a+1,a+v+1,a+1,a+v+2,a+v+1)}let M=e.createVertexArray();e.bindVertexArray(M),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(g),e.STATIC_DRAW);let D=e.getAttribLocation(p,"aPos");e.enableVertexAttribArray(D),e.vertexAttribPointer(D,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(h),e.STATIC_DRAW);let u=t=>e.getUniformLocation(p,t),c={view:u("uView"),center:u("uCenter"),size:u("uSize"),bend:u("uBend"),dist:u("uDist"),split:u("uSplit"),reveal:u("uReveal"),photo:u("uPhoto"),radius:u("uRadius"),aspect:u("uPhotoAspect"),par:u("uPar"),hay:u("uHay")},B=i.map(()=>e.createTexture()),F=i.map(()=>0),U=i.map((t,n)=>{let a=new Image;return a.crossOrigin="anonymous",a.referrerPolicy="no-referrer",a.decoding="async",a.addEventListener("load",()=>{e.bindTexture(e.TEXTURE_2D,B[n]),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),F[n]=1,R()},{once:!0}),a}),j=!1,K=()=>{j||(j=!0,U.forEach((t,n)=>t.src=i[n].img))};ce(o,()=>(K(),Promise.all(U.map(t=>se(t)))));let d=0,z=0,O=1,E=0,H=0,y=0,V=()=>{d=o.clientWidth,z=o.clientHeight;let t=o.currentCSSZoom||1;O=Math.min(2,(devicePixelRatio||1)*t),s.width=Math.max(1,Math.round(d*O)),s.height=Math.max(1,Math.round(z*O)),H=Math.min(z*.8,d*.3),E=H*(4/3),y=Math.max(14,d*.018)},Z=0,q=performance.now(),$=!1,G=!1,I=!1,l={x:0,v:0},_={x:0,v:0},r={off:0,vel:0,down:!1,x:0,t:0,v:0,moved:0,id:-1},Y=1/0,J=t=>{let n=Math.min(.05,(t-q)/1e3);q=t,r.down||(r.off+=(r.vel+ue)*n,r.vel*=Math.exp(-n*2.2));let a=r.off;$||(l.x=a,$=!0);let b=Math.ceil(n/.008);for(let A=0;A<b;A++){let m=n/b;l.v+=(34*(a-l.x)-2*Math.sqrt(34)*.95*l.v)*m,l.x+=l.v*m;let P=Math.min(1.4,Math.abs(l.v)*.55);_.v+=(28*(P-_.x)-2*Math.sqrt(28)*.8*_.v)*m,_.x+=_.v*m}let X=C(l.v*.0022,-.008,.008);e.viewport(0,0,s.width,s.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(p),e.bindVertexArray(M),e.uniform2f(c.view,d,z),e.uniform2f(c.size,E,H),e.uniform1f(c.bend,_.x),e.uniform1f(c.dist,Math.max(900,d*1.1)),e.uniform1f(c.split,X),e.uniform1i(c.photo,0),e.uniform1f(c.radius,14),e.activeTexture(e.TEXTURE0);let k=(performance.now()-Y)/1e3,re=E+y,oe=Math.floor(l.x),ne=Math.ceil((d/2+E)/re)+1;for(let A=oe-ne;A<=oe+ne;A++){let m=(A%S+S)%S,P=(A-l.x)*re;if(Math.abs(P)>d/2+E)continue;let ae=1-(1-C((k-.15-(P+d/2)/d*.45)/1.1))**3;ae<=0||(e.uniform1f(c.reveal,ae),e.uniform1f(c.par,C(P/(d*.5),-1.4,1.4)),e.uniform1f(c.aspect,U[m].naturalWidth?U[m].naturalWidth/U[m].naturalHeight:4/3),e.uniform1f(c.hay,F[m]),e.bindTexture(e.TEXTURE_2D,B[m]),e.uniform2f(c.center,P,0),e.drawElements(e.TRIANGLES,h.length,e.UNSIGNED_SHORT,0))}I?Z=requestAnimationFrame(J):G=!1},R=()=>{G||!I||(G=!0,q=performance.now(),Z=requestAnimationFrame(J))};new IntersectionObserver(([t])=>{I=t.isIntersecting,I&&(K(),Y===1/0&&(V(),Y=performance.now()+120)),R()},{root:W(o),rootMargin:"200px 0px"}).observe(o);let Q=0;new ResizeObserver(()=>{clearTimeout(Q),Q=setTimeout(()=>{V(),R()},80)}).observe(o),V();let N=o.closest(".tira-unica")||document.scrollingElement,ee=N.scrollTop;(N===document.scrollingElement?window:N).addEventListener("scroll",()=>{let t=N.scrollTop,n=t-ee;ee=t,!(!I||r.down)&&(r.vel=0,r.off+=n/Math.max(1,E+y)*.9,R())},{passive:!0}),o.addEventListener("wheel",t=>{let n=t.shiftKey&&!t.deltaX?t.deltaY:t.deltaX;if(Math.abs(n)<=Math.abs(t.shiftKey?0:t.deltaY))return;t.preventDefault();let a=t.deltaMode===1?16:t.deltaMode===2?d:1;r.vel=0,r.off+=n*a/Math.max(1,E+y)*.9,R()},{passive:!1}),o.addEventListener("pointerdown",t=>{t.button===0&&(r.down=!0,r.id=t.pointerId,r.x=t.clientX,r.t=performance.now(),r.v=0,r.vel=0,r.moved=0,o.classList.add("arrastra"),R())}),o.addEventListener("pointermove",t=>{if(!r.down||t.pointerId!==r.id)return;let n=performance.now(),a=o.currentCSSZoom||1,b=(t.clientX-r.x)/a;r.moved+=Math.abs(b),r.moved>6&&!o.hasPointerCapture(t.pointerId)&&o.setPointerCapture(t.pointerId);let X=Math.max(1,E+y);r.off-=b/X;let k=-b/X/Math.max(.008,(n-r.t)/1e3);r.v+=(k-r.v)*.35,r.x=t.clientX,r.t=n});let te=t=>{!r.down||t.pointerId!==r.id||(r.down=!1,r.vel=C(r.v,-6,6),o.classList.remove("arrastra"),R())};return o.addEventListener("pointerup",te),o.addEventListener("pointercancel",te),!0}async function he(o){if(!o||!matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("ligero")||await(window.__glSoftP||!1))return;let i=document.createElement("div");i.className="arc-robot",i.setAttribute("aria-hidden","true");let T=document.createElement("div"),w=document.createElement("canvas");T.append(w),i.append(T),o.append(i);let s=null,e=!1,f=!1,S=async()=>{if(!e){e=!0;try{let{Application:g}=await import("../assets/vendor/spline/runtime.js");s=new g(w),await s.load("assets/vendor/spline/robot.splinecode"),s.setBackgroundColor?.("transparent"),i.classList.add("listo"),f||s.stop?.();let h=[],M=performance.now(),D=M+2e3,u=c=>{if(h.push(c-M),M=c,c<D)return requestAnimationFrame(u);h.sort((B,F)=>B-F),f&&!document.hidden&&h[h.length>>1]>60&&(s.stop?.(),i.remove())};requestAnimationFrame(u)}catch{i.remove()}}};addEventListener("ligero",()=>{s?.stop?.(),f=!1,i.remove()},{once:!0});let L=document.documentElement,p=!1,v=()=>(L.dataset.area||"inicio")==="inicio",x=()=>{i.isConnected&&(f=p&&v(),f?s?s.play?.():S():s?.stop?.())};new MutationObserver(x).observe(L,{attributes:!0,attributeFilter:["data-area"]}),addEventListener("resize",()=>{f&&(f=!1,s?.stop?.())},{passive:!0}),ie(x),new IntersectionObserver(([g])=>{p=g.isIntersecting,x()},{root:W(o),rootMargin:"300px 0px"}).observe(o)}export{ve as a,he as b};
