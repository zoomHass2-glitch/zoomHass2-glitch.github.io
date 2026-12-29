import{a as v}from"./c-UGRGL467.js";import{a as k}from"./c-VBR5GHXM.js";import"./c-ILH3MJGW.js";import"./c-CQYIKVV7.js";import{c as y}from"./c-WLWUY4EH.js";import{a as w}from"./c-NUU3WAKX.js";var b=e=>e.replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]),h=(e,t)=>`<span class="tk-${e}">${b(t)}</span>`;function C(e){let t="",r=0;for(let n of e.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^<>]*)>/g)){if(t+=b(e.slice(r,n.index)),r=n.index+n[0].length,n[0].startsWith("<!--")){t+=h("com",n[0]);continue}t+=h("tag",`<${n[1]}${n[2]}`),t+=n[3].replace(/("[^"]*"|'[^']*')|([^\s="'/]+)|([\s\S])/g,(p,u,a,i)=>u?h("str",u):a?h("attr",a):b(i)),t+=h("tag",">")}return t+b(e.slice(r))}function T(e){let t="",r=0,n=!1,p=u=>b(u).replace(/#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|s|ms|deg|vw|vh|fr)?/g,a=>`<span class="tk-num">${a}</span>`);for(let u of e.matchAll(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'|[{}:;]|[^{}:;"'/]+|\//g)){let a=u[0],i=e.slice(u.index+a.length).trimStart()[0];a.startsWith("/*")?t+=h("com",a):a[0]==='"'||a[0]==="'"?t+=h("str",a):a==="{"?(r++,n=!1,t+=a):a==="}"?(r=Math.max(0,r-1),n=!1,t+=a):a===";"?(n=!1,t+=a):a===":"?(r>0&&!n&&(n=!0),t+=a):r===0||!n&&i==="{"?t+=h("sel",a):n?t+=p(a):t+=h("prop",a)}return t}var S={card:{html:`<article class="card">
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
}`}};function M(e){let t=e.querySelector(".live-ta"),r=e.querySelector(".live-hl code"),n=e.querySelector(".live-hl"),p=e.querySelector(".live-frame"),u=[...e.querySelectorAll(".live-tabs > button[data-file]")],a={html:S.card.html,css:S.card.css},i="html",f,m=()=>{r.innerHTML=(i==="html"?C(t.value):T(t.value))+`
`,n.scrollTop=t.scrollTop},o=()=>{p.srcdoc=`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${a.css}</style></head><body>${a.html}</body></html>`},l=s=>{i=s,u.forEach(c=>c.setAttribute("aria-selected",String(c.dataset.file===s))),t.value=a[s],t.scrollTop=0,m()};t.addEventListener("input",()=>{a[i]=t.value,m(),clearTimeout(f),f=setTimeout(o,160)}),t.addEventListener("scroll",()=>{n.scrollTop=t.scrollTop,n.scrollLeft=t.scrollLeft}),t.addEventListener("keydown",s=>{if(s.key!=="Tab"||s.shiftKey)return;s.preventDefault();let c=t.selectionStart;t.setRangeText("  ",c,t.selectionEnd,"end"),t.dispatchEvent(new Event("input"))}),u.forEach(s=>s.addEventListener("click",()=>l(s.dataset.file))),e.querySelectorAll("[data-preset]").forEach(s=>s.addEventListener("click",()=>{Object.assign(a,S[s.dataset.preset]),l(i),o()})),l("html"),o()}var $=[{id:"meta",t:"T\xEDtulo y descripci\xF3n con la b\xFAsqueda",d:"La etiqueta title y la meta description dicen lo que la gente busca.",up:2},{id:"speed",t:"Carga en menos de 2,5 s",d:"Im\xE1genes WebP, carga diferida y menos JavaScript.",up:1},{id:"mobile",t:"Perfecta en el m\xF3vil",d:"Google indexa primero la versi\xF3n m\xF3vil.",up:1},{id:"schema",t:"Datos estructurados",d:"JSON-LD para que Google muestre estrellas y precios.",up:1},{id:"local",t:"Ficha de Google Business",d:"Rese\xF1as, horario y ubicaci\xF3n para las b\xFAsquedas cercanas.",up:2},{id:"content",t:"Contenido \xFAtil y enlaces",d:"P\xE1ginas que responden dudas reales y otras webs que te citan.",up:1}],E=[["Pixel Caribe","pixelcaribe.do","Dise\xF1o de p\xE1ginas web en Santo Domingo | Pixel Caribe","Creamos p\xE1ginas web modernas para negocios dominicanos. Planes desde RD$ 15,000."],["Agencia Malec\xF3n","agenciamalecon.com","Agencia de dise\xF1o web y marketing digital en RD","Dise\xF1o web, redes sociales y campa\xF1as para empresas en Rep\xFAblica Dominicana."],["Web Express","webexpress.com.do","P\xE1ginas web r\xE1pidas y econ\xF3micas | Web Express RD","Tu p\xE1gina web lista en 7 d\xEDas con dominio, hosting y correo incluidos."],["Dise\xF1os Colonial","disenoscolonial.do","Dise\xF1o web profesional en la Zona Colonial","Sitios web a medida para restaurantes, hoteles y comercios."],["Studio Ozama","studioozama.com","Studio Ozama | Branding y desarrollo web","Identidad de marca y desarrollo web para marcas que quieren crecer."],["Click Santo Domingo","clicksd.com.do","Dise\xF1o de tiendas en l\xEDnea en Santo Domingo","Tiendas en l\xEDnea con pagos locales y env\xEDos a todo el pa\xEDs."],["Marca Digital","marcadigital.do","Marca Digital: agencia de SEO en Rep\xFAblica Dominicana","Posicionamiento web y campa\xF1as de Google Ads para pymes."],["Sitio R\xE1pido","sitiorapido.do","Plantillas de p\xE1ginas web para tu negocio","Elige una plantilla y publica tu web hoy mismo."]];function P(e){let t=e.querySelector(".seo-tasks"),r=e.querySelector(".serp-list");e.querySelector(".serp-meta").textContent="Simulaci\xF3n. Cerca de 1.240.000 resultados (0,41 segundos)";let n='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';t.innerHTML=$.map(i=>`<li><input type="checkbox" id="seo-${i.id}" data-id="${i.id}"><label for="seo-${i.id}"><span class="bx">${n}</span><b>${i.t}</b><em>+${i.up} ${i.up===1?"puesto":"puestos"}</em><small>${i.d}</small></label></li>`).join("");let p=new Set,u=()=>{let i=p.has("meta");return{me:!0,fav:"H",name:"Tu web",url:"tuweb.do",title:i?"Dise\xF1o web en Santo Domingo, r\xE1pido y optimizado | Tu web":"Inicio",desc:i?"Webs que cargan en menos de 2 segundos y aparecen en Google. Pide tu cotizaci\xF3n por WhatsApp y rec\xEDbela hoy.":"Bienvenidos a nuestra p\xE1gina web. Aqu\xED encontrar\xE1 informaci\xF3n sobre nosotros."}},a=()=>{let i=$.filter(o=>p.has(o.id)).reduce((o,l)=>o+l.up,0),f=Math.max(1,9-i),m=E.map(([o,l,s,c],d)=>({fav:o[0],name:o,url:l,title:s,desc:c,i:d}));m.splice(f-1,0,u()),r.innerHTML=m.map((o,l)=>{let s=o.me?"serp-me":`serp-${o.i}`,c=o.me&&p.has("schema");return`<li class="${o.me?"me":""}${c?" rich":""}" style="view-transition-name: ${s}">
          <span class="serp-pos">${l+1}</span>
          <span class="serp-site"><span class="serp-fav">${o.fav}</span><span>${o.name}<small>https://${o.url}</small></span></span>
          <span class="serp-t">${o.title}</span>
          ${c?'<span class="serp-stars">4,9 <span><i></i><i></i><i></i><i></i><i></i></span> 128 rese\xF1as, desde RD$ 25,000</span>':""}
          <p class="serp-d">${o.desc}</p>
        </li>`}).join("")};t.addEventListener("change",i=>{let f=i.target.dataset.id;if(!f)return;i.target.checked?p.add(f):p.delete(f);let m=e.querySelector(".serp"),o=(l=!0)=>{let s=r.querySelector("li.me");if(!s||m.scrollHeight<=m.clientHeight+2)return;let c=s.getBoundingClientRect().top-m.getBoundingClientRect().top+m.scrollTop-(m.clientHeight-s.offsetHeight)/2;m.scrollTo({top:Math.max(0,c),behavior:l&&!w.matches?"smooth":"auto"})};o(!1),document.startViewTransition&&!w.matches?document.startViewTransition(a).finished.then(()=>o()):(a(),o(!1))}),a()}var q=[{k:"lcp",name:"LCP",label:"Carga del contenido principal",good:2500,poor:4e3,w:30,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"cls",name:"CLS",label:"Estabilidad visual",good:.1,poor:.25,w:25,fmt:e=>e.toFixed(3)},{k:"inp",name:"INP",label:"Respuesta a la interacci\xF3n",good:200,poor:500,w:20,fmt:e=>`${Math.round(e)} ms`,wait:"Toca algo de la p\xE1gina"},{k:"fcp",name:"FCP",label:"Primer contenido visible",good:1800,poor:3e3,w:15,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"ttfb",name:"TTFB",label:"Respuesta del servidor",good:800,poor:1800,w:10,fmt:e=>`${Math.round(e)} ms`}],D=(e,t)=>t<=e.good?"good":t<=e.poor?"ni":"poor",L=(e,t)=>t<=e.good?100-t/e.good*10:t<=e.poor?90-(t-e.good)/(e.poor-e.good)*40:Math.max(0,50-(t-e.poor)/e.poor*50);function A(){let e=t=>{try{return CSS.supports(t)}catch{return!1}};return[["View Transitions","startViewTransition"in document,"startViewTransition()"],["Animaciones guiadas por scroll",e("animation-timeline: scroll()"),"animation-timeline"],["Selector padre",e("selector(:has(a))"),":has()"],["Container queries",e("container-type: inline-size"),"@container"],["Propiedades tipadas","registerProperty"in CSS,"@property"],["Popover nativo",Object.prototype.hasOwnProperty.call(HTMLElement.prototype,"popover"),"popover"],["Contenido oculto buscable","onbeforematch"in document.body,'hidden="until-found"'],["Color en OKLCH",e("color: color-mix(in oklch, red, blue)"),"color-mix()"],["Fondo de puntos sin tarjeta gr\xE1fica",!!document.createElement("canvas").getContext("2d"),"canvas 2D"],["M\xE1scara de revelado entre pantallas",e("mask-image: radial-gradient(#000, transparent)"),"mask-image"],["M\xE9tricas de rendimiento",typeof PerformanceObserver<"u"&&(PerformanceObserver.supportedEntryTypes||[]).includes("event"),"PerformanceObserver"],["M\xF3dulos bajo demanda",!0,"import()"]]}function z(e){return b(e).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b/g,(t,r,n,p)=>r?n?`<span class="tk-prop">${r}</span>${n}`:`<span class="tk-str">${r}</span>`:`<span class="tk-num">${p}</span>`)}function H(e){let t=e.querySelector(".audit-metrics"),r=e.querySelector(".as-ring"),n=e.querySelector(".as-n");t.innerHTML=q.map(o=>`<li data-k="${o.k}"><span>${o.name}<i></i></span><b>...</b><small>${o.label}</small></li>`).join("");let p='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',u='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';e.querySelector(".audit-feats").innerHTML=A().map(([o,l,s])=>`<li class="${l?"y":"n"}">${l?p:u}<span>${o}</span><code>${b(s)}</code></li>`).join("");let a=document.querySelector('script[type="application/ld+json"]');if(a)try{e.querySelector(".ld-code").innerHTML=z(JSON.stringify(JSON.parse(a.textContent),null,2))}catch{e.querySelector(".ld-code").textContent=a.textContent.trim()}let i=0,f=0,m=o=>{cancelAnimationFrame(f);let l=i,s=performance.now(),c=d=>{let g=w.matches?1:Math.min(1,(d-s)/1400);i=Math.round(l+(o-l)*(1-Math.pow(1-g,3))),n.textContent=i,g<1&&(f=requestAnimationFrame(c))};f=requestAnimationFrame(c)};return v(o=>{let l=0,s=0;for(let d of q){let g=t.querySelector(`[data-k="${d.k}"]`),x=o[d.k];if(x==null){g.querySelector("b").textContent=d.wait?"Sin medir":"...",d.wait&&(g.querySelector("small").textContent=`${d.label}. ${d.wait}.`),g.removeAttribute("data-s");continue}g.querySelector("b").textContent=d.fmt(x),g.querySelector("small").textContent=d.label,g.dataset.s=D(d,x),l+=L(d,x)*d.w,s+=d.w}if(!s)return;let c=Math.round(l/s);r.style.setProperty("--pct",c),r.style.setProperty("--ring",c>=90?"#0cce6b":c>=50?"#ffa400":"#ff4e42"),m(c)})}function B(e){let t=e.querySelector(".live"),r=e.querySelector(".audit");return y(t,M),y(e.querySelector(".seo"),P),y(r,H),y(e.querySelector(".web-wall"),n=>k(n,"web")),{}}export{B as init};
