import{a as Y,b as ie,c as se}from"./c-BDOAWISJ.js";var z=(n,i=0,A=1)=>Math.min(A,Math.max(i,n)),ue=`#version 300 es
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
}`,de=`#version 300 es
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
}`;function me(n,i){if(!n||!i.length)return!1;let A=matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches,w=matchMedia("(prefers-reduced-motion: reduce)").matches;if(document.documentElement.classList.contains("ligero")||window.__glSoftV||!A||w)return!1;let s=document.createElement("canvas"),e=s.getContext("webgl2",{premultipliedAlpha:!0,antialias:!0,alpha:!0});if(!e)return!1;n.classList.add("arc"),n.innerHTML="",s.className="arc-cv",s.setAttribute("aria-hidden","true"),n.append(s);let v=document.createElement("ul");v.className="sr-only",v.innerHTML=i.map(t=>`<li>${t.alt.replace(/[<&]/g,"")}</li>`).join(""),n.append(v);let b=i.length,x=(t,r)=>{let a=e.createShader(t);return e.shaderSource(a,r),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS)||console.warn("arco:",e.getShaderInfoLog(a)),a},l=e.createProgram();e.attachShader(l,x(e.VERTEX_SHADER,ue)),e.attachShader(l,x(e.FRAGMENT_SHADER,de)),e.linkProgram(l);let m=48,P=6,S=[];for(let t=0;t<=P;t++)for(let r=0;r<=m;r++)S.push(r/m-.5,t/P-.5);let g=[];for(let t=0;t<P;t++)for(let r=0;r<m;r++){let a=t*(m+1)+r;g.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}let I=e.createVertexArray();e.bindVertexArray(I),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(S),e.STATIC_DRAW);let D=e.getAttribLocation(l,"aPos");e.enableVertexAttribArray(D),e.vertexAttribPointer(D,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(g),e.STATIC_DRAW);let c=t=>e.getUniformLocation(l,t),u={view:c("uView"),center:c("uCenter"),size:c("uSize"),bend:c("uBend"),dist:c("uDist"),split:c("uSplit"),reveal:c("uReveal"),photo:c("uPhoto"),radius:c("uRadius"),aspect:c("uPhotoAspect"),par:c("uPar"),hay:c("uHay")},k=i.map(()=>e.createTexture()),W=i.map(()=>0),L=i.map((t,r)=>{let a=new Image;return a.crossOrigin="anonymous",a.referrerPolicy="no-referrer",a.decoding="async",a.addEventListener("load",()=>{e.bindTexture(e.TEXTURE_2D,k[r]),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),W[r]=1,R()},{once:!0}),a}),j=!1,K=()=>{j||(j=!0,L.forEach((t,r)=>t.src=i[r].img))};se(n,()=>(K(),Promise.all(L.map(t=>ie(t)))));let d=0,B=0,C=1,h=0,H=0,U=0,O=()=>{d=n.clientWidth,B=n.clientHeight;let t=n.currentCSSZoom||1;C=Math.min(2,(devicePixelRatio||1)*t),s.width=Math.max(1,Math.round(d*C)),s.height=Math.max(1,Math.round(B*C)),H=Math.min(B*.8,d*.3),h=H*(4/3),U=Math.max(14,d*.018)},Z=0,q=performance.now(),$=!1,G=!1,y=!1,f={x:0,v:0},E={x:0,v:0},o={off:0,vel:0,down:!1,x:0,t:0,v:0,moved:0,id:-1},V=1/0,J=t=>{let r=Math.min(.05,(t-q)/1e3);q=t,o.down||(o.off+=o.vel*r,o.vel*=Math.exp(-r*2.2));let a=o.off;$||(f.x=a,$=!0);let M=Math.ceil(r/.008);for(let T=0;T<M;T++){let p=r/M;f.v+=(34*(a-f.x)-2*Math.sqrt(34)*.95*f.v)*p,f.x+=f.v*p;let _=Math.min(1.4,Math.abs(f.v)*.55);E.v+=(28*(_-E.x)-2*Math.sqrt(28)*.8*E.v)*p,E.x+=E.v*p}let N=z(f.v*.0022,-.008,.008);e.viewport(0,0,s.width,s.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(l),e.bindVertexArray(I),e.uniform2f(u.view,d,B),e.uniform2f(u.size,h,H),e.uniform1f(u.bend,E.x),e.uniform1f(u.dist,Math.max(900,d*1.1)),e.uniform1f(u.split,N),e.uniform1i(u.photo,0),e.uniform1f(u.radius,14),e.activeTexture(e.TEXTURE0);let X=(performance.now()-V)/1e3,oe=h+U,ne=Math.floor(f.x),re=Math.ceil((d/2+h)/oe)+1;for(let T=ne-re;T<=ne+re;T++){let p=(T%b+b)%b,_=(T-f.x)*oe;if(Math.abs(_)>d/2+h)continue;let ae=1-(1-z((X-.15-(_+d/2)/d*.45)/1.1))**3;ae<=0||(e.uniform1f(u.reveal,ae),e.uniform1f(u.par,z(_/(d*.5),-1.4,1.4)),e.uniform1f(u.aspect,L[p].naturalWidth?L[p].naturalWidth/L[p].naturalHeight:4/3),e.uniform1f(u.hay,W[p]),e.bindTexture(e.TEXTURE_2D,k[p]),e.uniform2f(u.center,_,0),e.drawElements(e.TRIANGLES,g.length,e.UNSIGNED_SHORT,0))}let ce=X<2||Math.abs(a-f.x)>1e-4||Math.abs(f.v)>.001||E.x>.001||Math.abs(E.v)>.001||o.down||Math.abs(o.vel)>.001;y&&ce?Z=requestAnimationFrame(J):G=!1},R=()=>{G||!y||(G=!0,q=performance.now(),Z=requestAnimationFrame(J))};new IntersectionObserver(([t])=>{y=t.isIntersecting,y&&(K(),V===1/0&&(O(),V=performance.now()+120)),R()},{root:Y(n),rootMargin:"200px 0px"}).observe(n);let Q=0;new ResizeObserver(()=>{clearTimeout(Q),Q=setTimeout(()=>{O(),R()},80)}).observe(n),O();let F=n.closest(".tira-unica")||document.scrollingElement,ee=F.scrollTop;(F===document.scrollingElement?window:F).addEventListener("scroll",()=>{let t=F.scrollTop,r=t-ee;ee=t,!(!y||o.down)&&(o.vel=0,o.off+=r/Math.max(1,h+U)*.9,R())},{passive:!0}),n.addEventListener("wheel",t=>{let r=t.shiftKey&&!t.deltaX?t.deltaY:t.deltaX;if(Math.abs(r)<=Math.abs(t.shiftKey?0:t.deltaY))return;t.preventDefault();let a=t.deltaMode===1?16:t.deltaMode===2?d:1;o.vel=0,o.off+=r*a/Math.max(1,h+U)*.9,R()},{passive:!1}),n.addEventListener("pointerdown",t=>{t.button===0&&(o.down=!0,o.id=t.pointerId,o.x=t.clientX,o.t=performance.now(),o.v=0,o.vel=0,o.moved=0,n.classList.add("arrastra"),R())}),n.addEventListener("pointermove",t=>{if(!o.down||t.pointerId!==o.id)return;let r=performance.now(),a=n.currentCSSZoom||1,M=(t.clientX-o.x)/a;o.moved+=Math.abs(M),o.moved>6&&!n.hasPointerCapture(t.pointerId)&&n.setPointerCapture(t.pointerId);let N=Math.max(1,h+U);o.off-=M/N;let X=-M/N/Math.max(.008,(r-o.t)/1e3);o.v+=(X-o.v)*.35,o.x=t.clientX,o.t=r});let te=t=>{!o.down||t.pointerId!==o.id||(o.down=!1,o.vel=z(o.v,-6,6),n.classList.remove("arrastra"),R())};return n.addEventListener("pointerup",te),n.addEventListener("pointercancel",te),!0}async function pe(n){if(!n||!matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("ligero")||await(window.__glSoftP||!1))return;let i=document.createElement("div");i.className="arc-robot",i.setAttribute("aria-hidden","true");let A=document.createElement("div"),w=document.createElement("canvas");A.append(w),i.append(A),n.append(i);let s=null,e=!1,v=!1,b=async()=>{if(!e){e=!0;try{let{Application:x}=await import("../assets/vendor/spline/runtime.js");s=new x(w),await s.load("assets/vendor/spline/robot.splinecode"),s.setBackgroundColor?.("transparent"),i.classList.add("listo"),v||s.stop?.();let l=[],m=performance.now(),P=m+2e3,S=g=>{if(l.push(g-m),m=g,g<P)return requestAnimationFrame(S);l.sort((I,D)=>I-D),v&&!document.hidden&&l[l.length>>1]>60&&(s.stop?.(),i.remove())};requestAnimationFrame(S)}catch{i.remove()}}};addEventListener("ligero",()=>{s?.stop?.(),v=!1,i.remove()},{once:!0}),new IntersectionObserver(([x])=>{i.isConnected&&(v=x.isIntersecting,v?s?s.play?.():b():s?.stop?.())},{root:Y(n),rootMargin:"300px 0px"}).observe(n)}export{me as a,pe as b};
