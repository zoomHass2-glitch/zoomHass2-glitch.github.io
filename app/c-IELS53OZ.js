import{a as S}from"./c-UGRGL467.js";import{a as v}from"./c-R534HLNY.js";import"./c-XTRUYATI.js";import"./c-T7FEKN5W.js";import"./c-SINIUY6T.js";import{a as x}from"./c-DPNQPTTK.js";var b=e=>e.replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]),h=(e,t)=>`<span class="tk-${e}">${b(t)}</span>`;function q(e){let t="",r=0;for(let i of e.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^<>]*)>/g)){if(t+=b(e.slice(r,i.index)),r=i.index+i[0].length,i[0].startsWith("<!--")){t+=h("com",i[0]);continue}t+=h("tag",`<${i[1]}${i[2]}`),t+=i[3].replace(/("[^"]*"|'[^']*')|([^\s="'/]+)|([\s\S])/g,(p,u,a,s)=>u?h("str",u):a?h("attr",a):b(s)),t+=h("tag",">")}return t+b(e.slice(r))}function C(e){let t="",r=0,i=!1,p=u=>b(u).replace(/#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|s|ms|deg|vw|vh|fr)?/g,a=>`<span class="tk-num">${a}</span>`);for(let u of e.matchAll(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'|[{}:;]|[^{}:;"'/]+|\//g)){let a=u[0],s=e.slice(u.index+a.length).trimStart()[0];a.startsWith("/*")?t+=h("com",a):a[0]==='"'||a[0]==="'"?t+=h("str",a):a==="{"?(r++,i=!1,t+=a):a==="}"?(r=Math.max(0,r-1),i=!1,t+=a):a===";"?(i=!1,t+=a):a===":"?(r>0&&!i&&(i=!0),t+=a):r===0||!i&&s==="{"?t+=h("sel",a):i?t+=p(a):t+=h("prop",a)}return t}var w={card:{html:`<article class="card">
  <span class="tag">Nuevo</span>
  <h2>Anillo Zafiro</h2>
  <p>Plata 925 y zafiro azul, hecho a mano en Santo Domingo.</p>
  <button>Comprar, RD$ 18,500</button>
</article>`,css:`body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #0a0a0f;
  font-family: system-ui, sans-serif;
}
.card {
  width: 260px;
  padding: 24px;
  border-radius: 22px;
  background: linear-gradient(160deg, #2b6bff, #ff2ea6);
  color: white;
  box-shadow: 0 30px 60px -20px #ff2ea6;
  transition: transform .3s;
}
.card:hover { transform: translateY(-6px) rotate(-2deg); }
.tag {
  padding: 4px 10px;
  border-radius: 99px;
  background: #c8ff00;
  color: #0a0a0f;
  font-size: 12px;
  font-weight: 700;
}
h2 { margin: 18px 0 6px; font-size: 28px; }
p { margin: 0 0 18px; opacity: .85; }
button {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 12px;
  background: white;
  font-weight: 700;
  cursor: pointer;
}`},hero:{html:`<header class="hero">
  <p class="kicker">Estudio creativo</p>
  <h1>Ideas que <em>brillan</em></h1>
  <a href="#">Empezar un proyecto</a>
</header>`,css:`body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 30% 20%, #ff2ea6 0, transparent 40%),
    radial-gradient(circle at 80% 80%, #2b6bff 0, transparent 45%), #0a0a0f;
  color: white;
  font-family: system-ui, sans-serif;
  text-align: center;
}
.kicker { letter-spacing: .3em; text-transform: uppercase; opacity: .7; }
h1 { margin: 8px 0 26px; font-size: 64px; line-height: .95; }
em {
  font-style: normal;
  background: linear-gradient(90deg, #ffd60a, #c8ff00, #00e5ff);
  -webkit-background-clip: text;
  color: transparent;
}
a {
  padding: 14px 26px;
  border-radius: 99px;
  background: white;
  color: #0a0a0f;
  font-weight: 700;
  text-decoration: none;
}`},btn:{html:'<button class="magic">Haz clic aqu\xED</button>',css:`body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #0a0a0f;
}
.magic {
  position: relative;
  padding: 18px 34px;
  border: 0;
  border-radius: 14px;
  background: #0a0a0f;
  color: white;
  font: 700 18px system-ui, sans-serif;
  cursor: pointer;
  isolation: isolate;
  transition: transform .25s;
}
.magic::before {
  content: "";
  position: absolute;
  inset: -3px;
  z-index: -1;
  border-radius: 17px;
  background: linear-gradient(90deg, #ff6d5a, #ff2ea6, #ffd60a, #c8ff00, #00e5ff, #2b6bff);
  animation: hue 3s linear infinite;
}
.magic::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 14px;
  background: #0a0a0f;
}
.magic:hover { transform: scale(1.08); }
@keyframes hue {
  to { filter: hue-rotate(360deg); }
}`}};function T(e){let t=e.querySelector(".live-ta"),r=e.querySelector(".live-hl code"),i=e.querySelector(".live-hl"),p=e.querySelector(".live-frame"),u=[...e.querySelectorAll(".live-tabs > button[data-file]")],a={html:w.card.html,css:w.card.css},s="html",f,m=()=>{r.innerHTML=(s==="html"?q(t.value):C(t.value))+`
`,i.scrollTop=t.scrollTop},o=()=>{p.srcdoc=`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${a.css}</style></head><body>${a.html}</body></html>`},l=n=>{s=n,u.forEach(c=>c.setAttribute("aria-selected",String(c.dataset.file===n))),t.value=a[n],t.scrollTop=0,m()};t.addEventListener("input",()=>{a[s]=t.value,m(),clearTimeout(f),f=setTimeout(o,160)}),t.addEventListener("scroll",()=>{i.scrollTop=t.scrollTop,i.scrollLeft=t.scrollLeft}),t.addEventListener("keydown",n=>{if(n.key!=="Tab"||n.shiftKey)return;n.preventDefault();let c=t.selectionStart;t.setRangeText("  ",c,t.selectionEnd,"end"),t.dispatchEvent(new Event("input"))}),u.forEach(n=>n.addEventListener("click",()=>l(n.dataset.file))),e.querySelectorAll("[data-preset]").forEach(n=>n.addEventListener("click",()=>{Object.assign(a,w[n.dataset.preset]),l(s),o()})),l("html"),o()}var k=[{id:"meta",t:"T\xEDtulo y descripci\xF3n con la b\xFAsqueda",d:"La etiqueta title y la meta description dicen lo que la gente busca.",up:2},{id:"speed",t:"Carga en menos de 2,5 s",d:"Im\xE1genes WebP, carga diferida y menos JavaScript.",up:1},{id:"mobile",t:"Perfecta en el m\xF3vil",d:"Google indexa primero la versi\xF3n m\xF3vil.",up:1},{id:"schema",t:"Datos estructurados",d:"JSON-LD para que Google muestre estrellas y precios.",up:1},{id:"local",t:"Ficha de Google Business",d:"Rese\xF1as, horario y ubicaci\xF3n para las b\xFAsquedas cercanas.",up:2},{id:"content",t:"Contenido \xFAtil y enlaces",d:"P\xE1ginas que responden dudas reales y otras webs que te citan.",up:1}],M=[["Pixel Caribe","pixelcaribe.do","Dise\xF1o de p\xE1ginas web en Santo Domingo | Pixel Caribe","Creamos p\xE1ginas web modernas para negocios dominicanos. Planes desde RD$ 15,000."],["Agencia Malec\xF3n","agenciamalecon.com","Agencia de dise\xF1o web y marketing digital en RD","Dise\xF1o web, redes sociales y campa\xF1as para empresas en Rep\xFAblica Dominicana."],["Web Express","webexpress.com.do","P\xE1ginas web r\xE1pidas y econ\xF3micas | Web Express RD","Tu p\xE1gina web lista en 7 d\xEDas con dominio, hosting y correo incluidos."],["Dise\xF1os Colonial","disenoscolonial.do","Dise\xF1o web profesional en la Zona Colonial","Sitios web a medida para restaurantes, hoteles y comercios."],["Studio Ozama","studioozama.com","Studio Ozama | Branding y desarrollo web","Identidad de marca y desarrollo web para marcas que quieren crecer."],["Click Santo Domingo","clicksd.com.do","Dise\xF1o de tiendas en l\xEDnea en Santo Domingo","Tiendas en l\xEDnea con pagos locales y env\xEDos a todo el pa\xEDs."],["Marca Digital","marcadigital.do","Marca Digital: agencia de SEO en Rep\xFAblica Dominicana","Posicionamiento web y campa\xF1as de Google Ads para pymes."],["Sitio R\xE1pido","sitiorapido.do","Plantillas de p\xE1ginas web para tu negocio","Elige una plantilla y publica tu web hoy mismo."]];function E(e){let t=e.querySelector(".seo-tasks"),r=e.querySelector(".serp-list");e.querySelector(".serp-meta").textContent="Simulaci\xF3n. Cerca de 1.240.000 resultados (0,41 segundos)";let i='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';t.innerHTML=k.map(s=>`<li><input type="checkbox" id="seo-${s.id}" data-id="${s.id}"><label for="seo-${s.id}"><span class="bx">${i}</span><b>${s.t}</b><em>+${s.up} ${s.up===1?"puesto":"puestos"}</em><small>${s.d}</small></label></li>`).join("");let p=new Set,u=()=>{let s=p.has("meta");return{me:!0,fav:"H",name:"Tu web",url:"tuweb.do",title:s?"Dise\xF1o web en Santo Domingo, r\xE1pido y optimizado | Tu web":"Inicio",desc:s?"Webs que cargan en menos de 2 segundos y aparecen en Google. Pide tu cotizaci\xF3n por WhatsApp y rec\xEDbela hoy.":"Bienvenidos a nuestra p\xE1gina web. Aqu\xED encontrar\xE1 informaci\xF3n sobre nosotros."}},a=()=>{let s=k.filter(o=>p.has(o.id)).reduce((o,l)=>o+l.up,0),f=Math.max(1,9-s),m=M.map(([o,l,n,c],d)=>({fav:o[0],name:o,url:l,title:n,desc:c,i:d}));m.splice(f-1,0,u()),r.innerHTML=m.map((o,l)=>{let n=o.me?"serp-me":`serp-${o.i}`,c=o.me&&p.has("schema");return`<li class="${o.me?"me":""}${c?" rich":""}" style="view-transition-name: ${n}">
          <span class="serp-pos">${l+1}</span>
          <span class="serp-site"><span class="serp-fav">${o.fav}</span><span>${o.name}<small>https://${o.url}</small></span></span>
          <span class="serp-t">${o.title}</span>
          ${c?'<span class="serp-stars">4,9 <span><i></i><i></i><i></i><i></i><i></i></span> 128 rese\xF1as, desde RD$ 25,000</span>':""}
          <p class="serp-d">${o.desc}</p>
        </li>`}).join("")};t.addEventListener("change",s=>{let f=s.target.dataset.id;if(!f)return;s.target.checked?p.add(f):p.delete(f);let m=e.querySelector(".serp"),o=(l=!0)=>{let n=r.querySelector("li.me");if(!n||m.scrollHeight<=m.clientHeight+2)return;let c=n.getBoundingClientRect().top-m.getBoundingClientRect().top+m.scrollTop-(m.clientHeight-n.offsetHeight)/2;m.scrollTo({top:Math.max(0,c),behavior:l&&!x.matches?"smooth":"auto"})};o(!1),document.startViewTransition&&!x.matches?document.startViewTransition(a).finished.then(()=>o()):(a(),o(!1))}),a()}var $=[{k:"lcp",name:"LCP",label:"Carga del contenido principal",good:2500,poor:4e3,w:30,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"cls",name:"CLS",label:"Estabilidad visual",good:.1,poor:.25,w:25,fmt:e=>e.toFixed(3)},{k:"inp",name:"INP",label:"Respuesta a la interacci\xF3n",good:200,poor:500,w:20,fmt:e=>`${Math.round(e)} ms`,wait:"Toca algo de la p\xE1gina"},{k:"fcp",name:"FCP",label:"Primer contenido visible",good:1800,poor:3e3,w:15,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"ttfb",name:"TTFB",label:"Respuesta del servidor",good:800,poor:1800,w:10,fmt:e=>`${Math.round(e)} ms`}],P=(e,t)=>t<=e.good?"good":t<=e.poor?"ni":"poor",D=(e,t)=>t<=e.good?100-t/e.good*10:t<=e.poor?90-(t-e.good)/(e.poor-e.good)*40:Math.max(0,50-(t-e.poor)/e.poor*50);function L(){let e=t=>{try{return CSS.supports(t)}catch{return!1}};return[["View Transitions","startViewTransition"in document,"startViewTransition()"],["Animaciones guiadas por scroll",e("animation-timeline: scroll()"),"animation-timeline"],["Selector padre",e("selector(:has(a))"),":has()"],["Container queries",e("container-type: inline-size"),"@container"],["Propiedades tipadas","registerProperty"in CSS,"@property"],["Popover nativo",Object.prototype.hasOwnProperty.call(HTMLElement.prototype,"popover"),"popover"],["Contenido oculto buscable","onbeforematch"in document.body,'hidden="until-found"'],["Color en OKLCH",e("color: color-mix(in oklch, red, blue)"),"color-mix()"],["Fondo de puntos sin tarjeta gr\xE1fica",!!document.createElement("canvas").getContext("2d"),"canvas 2D"],["M\xE1scara de revelado entre pantallas",e("mask-image: radial-gradient(#000, transparent)"),"mask-image"],["M\xE9tricas de rendimiento",typeof PerformanceObserver<"u"&&(PerformanceObserver.supportedEntryTypes||[]).includes("event"),"PerformanceObserver"],["M\xF3dulos bajo demanda",!0,"import()"]]}function A(e){return b(e).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b/g,(t,r,i,p)=>r?i?`<span class="tk-prop">${r}</span>${i}`:`<span class="tk-str">${r}</span>`:`<span class="tk-num">${p}</span>`)}function z(e){let t=e.querySelector(".audit-metrics"),r=e.querySelector(".as-ring"),i=e.querySelector(".as-n");t.innerHTML=$.map(o=>`<li data-k="${o.k}"><span>${o.name}<i></i></span><b>...</b><small>${o.label}</small></li>`).join("");let p='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',u='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';e.querySelector(".audit-feats").innerHTML=L().map(([o,l,n])=>`<li class="${l?"y":"n"}">${l?p:u}<span>${o}</span><code>${b(n)}</code></li>`).join("");let a=document.querySelector('script[type="application/ld+json"]');if(a)try{e.querySelector(".ld-code").innerHTML=A(JSON.stringify(JSON.parse(a.textContent),null,2))}catch{e.querySelector(".ld-code").textContent=a.textContent.trim()}let s=0,f=0,m=o=>{cancelAnimationFrame(f);let l=s,n=performance.now(),c=d=>{let g=x.matches?1:Math.min(1,(d-n)/1400);s=Math.round(l+(o-l)*(1-Math.pow(1-g,3))),i.textContent=s,g<1&&(f=requestAnimationFrame(c))};f=requestAnimationFrame(c)};return S(o=>{let l=0,n=0;for(let d of $){let g=t.querySelector(`[data-k="${d.k}"]`),y=o[d.k];if(y==null){g.querySelector("b").textContent=d.wait?"Sin medir":"...",d.wait&&(g.querySelector("small").textContent=`${d.label}. ${d.wait}.`),g.removeAttribute("data-s");continue}g.querySelector("b").textContent=d.fmt(y),g.querySelector("small").textContent=d.label,g.dataset.s=P(d,y),l+=D(d,y)*d.w,n+=d.w}if(!n)return;let c=Math.round(l/n);r.style.setProperty("--pct",c),r.style.setProperty("--ring",c>=90?"#0cce6b":c>=50?"#ffa400":"#ff4e42"),m(c)})}function j(e){let t=e.querySelector(".live"),r=e.querySelector(".audit");return t&&T(t),E(e.querySelector(".seo")),r&&z(r),v(e.querySelector(".web-wall"),"web"),{}}export{j as init};
