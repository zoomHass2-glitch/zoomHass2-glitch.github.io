import{a as Y,b as ie,c as se}from"./c-BDOAWISJ.js";var X=(r,i=0,A=1)=>Math.min(A,Math.max(i,r)),ce=.11,ue=`#version 300 es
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
}`;function me(r,i){if(!r||!i.length)return!1;let A=matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches,I=matchMedia("(prefers-reduced-motion: reduce)").matches;if(document.documentElement.classList.contains("ligero")||window.__glSoftV||!A||I)return!1;let s=document.createElement("canvas"),e=s.getContext("webgl2",{premultipliedAlpha:!0,antialias:!0,alpha:!0});if(!e)return!1;r.classList.add("arc"),r.innerHTML="",s.className="arc-cv",s.setAttribute("aria-hidden","true"),r.append(s);let v=document.createElement("ul");v.className="sr-only",v.innerHTML=i.map(t=>`<li>${t.alt.replace(/[<&]/g,"")}</li>`).join(""),r.append(v);let P=i.length,E=(t,n)=>{let a=e.createShader(t);return e.shaderSource(a,n),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS)||console.warn("arco:",e.getShaderInfoLog(a)),a},f=e.createProgram();e.attachShader(f,E(e.VERTEX_SHADER,ue)),e.attachShader(f,E(e.FRAGMENT_SHADER,de)),e.linkProgram(f);let l=48,S=6,b=[];for(let t=0;t<=S;t++)for(let n=0;n<=l;n++)b.push(n/l-.5,t/S-.5);let x=[];for(let t=0;t<S;t++)for(let n=0;n<l;n++){let a=t*(l+1)+n;x.push(a,a+1,a+l+1,a+1,a+l+2,a+l+1)}let w=e.createVertexArray();e.bindVertexArray(w),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(b),e.STATIC_DRAW);let D=e.getAttribLocation(f,"aPos");e.enableVertexAttribArray(D),e.vertexAttribPointer(D,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(x),e.STATIC_DRAW);let c=t=>e.getUniformLocation(f,t),u={view:c("uView"),center:c("uCenter"),size:c("uSize"),bend:c("uBend"),dist:c("uDist"),split:c("uSplit"),reveal:c("uReveal"),photo:c("uPhoto"),radius:c("uRadius"),aspect:c("uPhotoAspect"),par:c("uPar"),hay:c("uHay")},k=i.map(()=>e.createTexture()),W=i.map(()=>0),L=i.map((t,n)=>{let a=new Image;return a.crossOrigin="anonymous",a.referrerPolicy="no-referrer",a.decoding="async",a.addEventListener("load",()=>{e.bindTexture(e.TEXTURE_2D,k[n]),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),W[n]=1,g()},{once:!0}),a}),j=!1,K=()=>{j||(j=!0,L.forEach((t,n)=>t.src=i[n].img))};se(r,()=>(K(),Promise.all(L.map(t=>ie(t)))));let d=0,B=0,z=1,h=0,C=0,U=0,H=()=>{d=r.clientWidth,B=r.clientHeight;let t=r.currentCSSZoom||1;z=Math.min(2,(devicePixelRatio||1)*t),s.width=Math.max(1,Math.round(d*z)),s.height=Math.max(1,Math.round(B*z)),C=Math.min(B*.8,d*.3),h=C*(4/3),U=Math.max(14,d*.018)},Z=0,O=performance.now(),$=!1,V=!1,y=!1,m={x:0,v:0},T={x:0,v:0},o={off:0,vel:0,down:!1,x:0,t:0,v:0,moved:0,id:-1},q=1/0,J=t=>{let n=Math.min(.05,(t-O)/1e3);O=t,o.down||(o.off+=(o.vel+ce)*n,o.vel*=Math.exp(-n*2.2));let a=o.off;$||(m.x=a,$=!0);let M=Math.ceil(n/.008);for(let R=0;R<M;R++){let p=n/M;m.v+=(34*(a-m.x)-2*Math.sqrt(34)*.95*m.v)*p,m.x+=m.v*p;let _=Math.min(1.4,Math.abs(m.v)*.55);T.v+=(28*(_-T.x)-2*Math.sqrt(28)*.8*T.v)*p,T.x+=T.v*p}let N=X(m.v*.0022,-.008,.008);e.viewport(0,0,s.width,s.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(f),e.bindVertexArray(w),e.uniform2f(u.view,d,B),e.uniform2f(u.size,h,C),e.uniform1f(u.bend,T.x),e.uniform1f(u.dist,Math.max(900,d*1.1)),e.uniform1f(u.split,N),e.uniform1i(u.photo,0),e.uniform1f(u.radius,14),e.activeTexture(e.TEXTURE0);let G=(performance.now()-q)/1e3,oe=h+U,re=Math.floor(m.x),ne=Math.ceil((d/2+h)/oe)+1;for(let R=re-ne;R<=re+ne;R++){let p=(R%P+P)%P,_=(R-m.x)*oe;if(Math.abs(_)>d/2+h)continue;let ae=1-(1-X((G-.15-(_+d/2)/d*.45)/1.1))**3;ae<=0||(e.uniform1f(u.reveal,ae),e.uniform1f(u.par,X(_/(d*.5),-1.4,1.4)),e.uniform1f(u.aspect,L[p].naturalWidth?L[p].naturalWidth/L[p].naturalHeight:4/3),e.uniform1f(u.hay,W[p]),e.bindTexture(e.TEXTURE_2D,k[p]),e.uniform2f(u.center,_,0),e.drawElements(e.TRIANGLES,x.length,e.UNSIGNED_SHORT,0))}y?Z=requestAnimationFrame(J):V=!1},g=()=>{V||!y||(V=!0,O=performance.now(),Z=requestAnimationFrame(J))};new IntersectionObserver(([t])=>{y=t.isIntersecting,y&&(K(),q===1/0&&(H(),q=performance.now()+120)),g()},{root:Y(r),rootMargin:"200px 0px"}).observe(r);let Q=0;new ResizeObserver(()=>{clearTimeout(Q),Q=setTimeout(()=>{H(),g()},80)}).observe(r),H();let F=r.closest(".tira-unica")||document.scrollingElement,ee=F.scrollTop;(F===document.scrollingElement?window:F).addEventListener("scroll",()=>{let t=F.scrollTop,n=t-ee;ee=t,!(!y||o.down)&&(o.vel=0,o.off+=n/Math.max(1,h+U)*.9,g())},{passive:!0}),r.addEventListener("wheel",t=>{let n=t.shiftKey&&!t.deltaX?t.deltaY:t.deltaX;if(Math.abs(n)<=Math.abs(t.shiftKey?0:t.deltaY))return;t.preventDefault();let a=t.deltaMode===1?16:t.deltaMode===2?d:1;o.vel=0,o.off+=n*a/Math.max(1,h+U)*.9,g()},{passive:!1}),r.addEventListener("pointerdown",t=>{t.button===0&&(o.down=!0,o.id=t.pointerId,o.x=t.clientX,o.t=performance.now(),o.v=0,o.vel=0,o.moved=0,r.classList.add("arrastra"),g())}),r.addEventListener("pointermove",t=>{if(!o.down||t.pointerId!==o.id)return;let n=performance.now(),a=r.currentCSSZoom||1,M=(t.clientX-o.x)/a;o.moved+=Math.abs(M),o.moved>6&&!r.hasPointerCapture(t.pointerId)&&r.setPointerCapture(t.pointerId);let N=Math.max(1,h+U);o.off-=M/N;let G=-M/N/Math.max(.008,(n-o.t)/1e3);o.v+=(G-o.v)*.35,o.x=t.clientX,o.t=n});let te=t=>{!o.down||t.pointerId!==o.id||(o.down=!1,o.vel=X(o.v,-6,6),r.classList.remove("arrastra"),g())};return r.addEventListener("pointerup",te),r.addEventListener("pointercancel",te),!0}async function pe(r){if(!r||!matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("ligero")||await(window.__glSoftP||!1))return;let i=document.createElement("div");i.className="arc-robot",i.setAttribute("aria-hidden","true");let A=document.createElement("div"),I=document.createElement("canvas");A.append(I),i.append(A),r.append(i);let s=null,e=!1,v=!1,P=async()=>{if(!e){e=!0;try{let{Application:E}=await import("../assets/vendor/spline/runtime.js");s=new E(I),await s.load("assets/vendor/spline/robot.splinecode"),s.setBackgroundColor?.("transparent"),i.classList.add("listo"),v||s.stop?.();let f=[],l=performance.now(),S=l+2e3,b=x=>{if(f.push(x-l),l=x,x<S)return requestAnimationFrame(b);f.sort((w,D)=>w-D),v&&!document.hidden&&f[f.length>>1]>60&&(s.stop?.(),i.remove())};requestAnimationFrame(b)}catch{i.remove()}}};addEventListener("ligero",()=>{s?.stop?.(),v=!1,i.remove()},{once:!0}),new IntersectionObserver(([E])=>{i.isConnected&&(v=E.isIntersecting,v?s?s.play?.():P():s?.stop?.())},{root:Y(r),rootMargin:"300px 0px"}).observe(r)}export{me as a,pe as b};
