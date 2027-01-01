"use strict";const clamp=(e,a=0,r=1)=>Math.min(r,Math.max(a,e)),DERIVA=.11,VERT=`#version 300 es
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
}`,FRAG=`#version 300 es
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
}`;let cv,gl,prog,vao,nIdx=0,paralelo=null,U=null,roto=!1,urls=[],fotos=[],hay=[],aspecto=[],W=0,H=0,dpr=1,pw=0,ph=0,gap=0,visible=!1,running=!1,started=!1,then=0,born=1/0;const pos={x:0,v:0},bend={x:0,v:0},drag={off:0,vel:0,down:!1},raf=self.requestAnimationFrame?e=>self.requestAnimationFrame(e):e=>setTimeout(()=>e(performance.now()),16);function iniciar(e){if(cv=e,gl=cv.getContext("webgl2",{premultipliedAlpha:!0,antialias:!1,alpha:!0,powerPreference:"low-power"}),!gl)return!1;paralelo=gl.getExtension("KHR_parallel_shader_compile");const a=(o,n)=>{const t=gl.createShader(o);return gl.shaderSource(t,n),gl.compileShader(t),t};prog=gl.createProgram();const r=a(gl.VERTEX_SHADER,VERT),s=a(gl.FRAGMENT_SHADER,FRAG);gl.attachShader(prog,r),gl.attachShader(prog,s),gl.bindAttribLocation(prog,0,"aPos"),gl.linkProgram(prog),prog._vs=r,prog._fs=s;const i=48,c=6,v=[];for(let o=0;o<=c;o++)for(let n=0;n<=i;n++)v.push(n/i-.5,o/c-.5);const f=[];for(let o=0;o<c;o++)for(let n=0;n<i;n++){const t=o*(i+1)+n;f.push(t,t+1,t+i+1,t+1,t+i+2,t+i+1)}return nIdx=f.length,vao=gl.createVertexArray(),gl.bindVertexArray(vao),gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()),gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW),gl.enableVertexAttribArray(0),gl.vertexAttribPointer(0,2,gl.FLOAT,!1,0,0),gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()),gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(f),gl.STATIC_DRAW),fotos=urls.map(()=>gl.createTexture()),hay=urls.map(()=>0),aspecto=urls.map(()=>4/3),!0}function programaListo(){if(U)return!0;if(roto||paralelo&&!gl.getProgramParameter(prog,paralelo.COMPLETION_STATUS_KHR))return!1;if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return console.warn("arco:",gl.getShaderInfoLog(prog._vs)||gl.getShaderInfoLog(prog._fs)||gl.getProgramInfoLog(prog)),roto=!0,postMessage({t:"fallo"}),!1;const e=a=>gl.getUniformLocation(prog,a);return U={view:e("uView"),center:e("uCenter"),size:e("uSize"),bend:e("uBend"),dist:e("uDist"),split:e("uSplit"),reveal:e("uReveal"),photo:e("uPhoto"),radius:e("uRadius"),aspect:e("uPhotoAspect"),par:e("uPar"),hay:e("uHay")},!0}let subida=Promise.resolve();const turno=()=>subida=subida.then(()=>new Promise(e=>raf(e)));async function traer(e,a){let r;try{const s=await fetch(e,{mode:"cors",credentials:"omit",referrerPolicy:"no-referrer"});if(!s.ok)return;r=await createImageBitmap(await s.blob(),{premultiplyAlpha:"none"})}catch(s){return}if(await turno(),gl.isContextLost()){r.close();return}aspecto[a]=r.width/r.height,gl.bindTexture(gl.TEXTURE_2D,fotos[a]),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,r),r.close(),gl.generateMipmap(gl.TEXTURE_2D),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE),hay[a]=1,wake()}let cargando=null;const cargar=()=>cargando||(cargando=Promise.all(urls.map(traer)).then(()=>postMessage({t:"cargadas"})));function tam(e){W=e.W,H=e.H,dpr=e.dpr,cv.width=Math.max(1,Math.round(W*dpr)),cv.height=Math.max(1,Math.round(H*dpr)),ph=Math.min(H*.8,W*.3),pw=ph*(4/3),gap=Math.max(14,W*.018)}function frame(e){if(!programaListo()){then=e,!roto&&visible?raf(frame):running=!1;return}const a=Math.min(.05,(e-then)/1e3);then=e,drag.down||(drag.off+=(drag.vel+.11)*a,drag.vel*=Math.exp(-a*2.2));const r=drag.off;started||(pos.x=r,started=!0);const s=Math.ceil(a/.008);for(let t=0;t<s;t++){const u=a/s;pos.v+=(34*(r-pos.x)-2*Math.sqrt(34)*.95*pos.v)*u,pos.x+=pos.v*u;const l=Math.min(1.4,Math.abs(pos.v)*.55);bend.v+=(28*(l-bend.x)-2*Math.sqrt(28)*.8*bend.v)*u,bend.x+=bend.v*u}const i=urls.length,c=clamp(pos.v*.0022,-.008,.008);gl.viewport(0,0,cv.width,cv.height),gl.clearColor(0,0,0,0),gl.clear(gl.COLOR_BUFFER_BIT),gl.enable(gl.BLEND),gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA),gl.useProgram(prog),gl.bindVertexArray(vao),gl.uniform2f(U.view,W,H),gl.uniform2f(U.size,pw,ph),gl.uniform1f(U.bend,bend.x),gl.uniform1f(U.dist,Math.max(900,W*1.1)),gl.uniform1f(U.split,c),gl.uniform1i(U.photo,0),gl.uniform1f(U.radius,14),gl.activeTexture(gl.TEXTURE0);const v=(performance.now()-born)/1e3,f=pw+gap,o=Math.floor(pos.x),n=Math.ceil((W/2+pw)/f)+1;for(let t=o-n;t<=o+n;t++){const u=(t%i+i)%i,l=(t-pos.x)*f;if(Math.abs(l)>W/2+pw)continue;const p=1-(1-clamp((v-.15-(l+W/2)/W*.45)/1.1))**3;p<=0||(gl.uniform1f(U.reveal,p),gl.uniform1f(U.par,clamp(l/(W*.5),-1.4,1.4)),gl.uniform1f(U.aspect,aspecto[u]),gl.uniform1f(U.hay,hay[u]),gl.bindTexture(gl.TEXTURE_2D,fotos[u]),gl.uniform2f(U.center,l,0),gl.drawElements(gl.TRIANGLES,nIdx,gl.UNSIGNED_SHORT,0))}visible?raf(frame):running=!1}function wake(){running||!visible||!gl||(running=!0,then=performance.now(),raf(frame))}onmessage=({data:e})=>{switch(e.t){case"init":if(urls=e.fotos,!iniciar(e.canvas)){postMessage({t:"fallo"});return}postMessage({t:"listo"});break;case"tam":tam(e),wake();break;case"vis":visible=e.v,visible&&(cargar(),born===1/0&&(born=performance.now()+120)),wake();break;case"carga":cargar();break;case"off":drag.vel=0,drag.off+=e.d,wake();break;case"baja":drag.down=!0,drag.vel=0,wake();break;case"suelta":drag.down=!1,drag.vel=e.vel,wake();break}};
