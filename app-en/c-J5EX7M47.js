import{a as v}from"./c-KRJRPZJG.js";import{a as k}from"./c-FCRDLULK.js";import"./c-BFNDY4EE.js";import"./c-UHNLN5DV.js";import{c as y}from"./c-L2CRKKJ4.js";import{a as x}from"./c-RQWOSFTD.js";var b=e=>e.replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]),g=(e,t)=>`<span class="tk-${e}">${b(t)}</span>`;function T(e){let t="",r=0;for(let o of e.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^<>]*)>/g)){if(t+=b(e.slice(r,o.index)),r=o.index+o[0].length,o[0].startsWith("<!--")){t+=g("com",o[0]);continue}t+=g("tag",`<${o[1]}${o[2]}`),t+=o[3].replace(/("[^"]*"|'[^']*')|([^\s="'/]+)|([\s\S])/g,(p,u,n,i)=>u?g("str",u):n?g("attr",n):b(i)),t+=g("tag",">")}return t+b(e.slice(r))}function q(e){let t="",r=0,o=!1,p=u=>b(u).replace(/#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|s|ms|deg|vw|vh|fr)?/g,n=>`<span class="tk-num">${n}</span>`);for(let u of e.matchAll(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'|[{}:;]|[^{}:;"'/]+|\//g)){let n=u[0],i=e.slice(u.index+n.length).trimStart()[0];n.startsWith("/*")?t+=g("com",n):n[0]==='"'||n[0]==="'"?t+=g("str",n):n==="{"?(r++,o=!1,t+=n):n==="}"?(r=Math.max(0,r-1),o=!1,t+=n):n===";"?(o=!1,t+=n):n===":"?(r>0&&!o&&(o=!0),t+=n):r===0||!o&&i==="{"?t+=g("sel",n):o?t+=p(n):t+=g("prop",n)}return t}var S={card:{html:`<article class="card">
  <span class="tag">New</span>
  <h2>Sapphire Ring</h2>
  <p>925 silver and blue sapphire, handmade in Santo Domingo.</p>
  <button>Buy, RD$ 18,500</button>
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
  <p class="kicker">Creative studio</p>
  <h1>Ideas that <em>shine</em></h1>
  <a href="#">Start a project</a>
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
}`},btn:{html:'<button class="magic">Click here</button>',css:`body {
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
}`}};function M(e){let t=e.querySelector(".live-ta"),r=e.querySelector(".live-hl code"),o=e.querySelector(".live-hl"),p=e.querySelector(".live-frame"),u=[...e.querySelectorAll(".live-tabs > button[data-file]")],n={html:S.card.html,css:S.card.css},i="html",f,m=()=>{r.innerHTML=(i==="html"?T(t.value):q(t.value))+`
`,o.scrollTop=t.scrollTop},a=()=>{p.srcdoc=`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${n.css}</style></head><body>${n.html}</body></html>`},l=s=>{i=s,u.forEach(c=>c.setAttribute("aria-selected",String(c.dataset.file===s))),t.value=n[s],t.scrollTop=0,m()};t.addEventListener("input",()=>{n[i]=t.value,m(),clearTimeout(f),f=setTimeout(a,160)}),t.addEventListener("scroll",()=>{o.scrollTop=t.scrollTop,o.scrollLeft=t.scrollLeft}),t.addEventListener("keydown",s=>{if(s.key!=="Tab"||s.shiftKey)return;s.preventDefault();let c=t.selectionStart;t.setRangeText("  ",c,t.selectionEnd,"end"),t.dispatchEvent(new Event("input"))}),u.forEach(s=>s.addEventListener("click",()=>l(s.dataset.file))),e.querySelectorAll("[data-preset]").forEach(s=>s.addEventListener("click",()=>{Object.assign(n,S[s.dataset.preset]),l(i),a()})),l("html"),a()}var $=[{id:"meta",t:"Title and description that match the search",d:"The title tag and meta description say what people are searching for.",up:2},{id:"speed",t:"Loads in under 2.5 s",d:"WebP images, lazy loading and less JavaScript.",up:1},{id:"mobile",t:"Flawless on mobile",d:"Google indexes the mobile version first.",up:1},{id:"schema",t:"Structured data",d:"JSON-LD so Google shows stars and prices.",up:1},{id:"local",t:"Google Business Profile",d:"Reviews, hours and location for nearby searches.",up:2},{id:"content",t:"Useful content and links",d:"Pages that answer real questions and other sites that cite you.",up:1}],E=[["Pixel Caribe","pixelcaribe.do","Website design in Santo Domingo | Pixel Caribe","We build modern websites for Dominican businesses. Plans from RD$ 15,000."],["Agencia Malec\xF3n","agenciamalecon.com","Web design and digital marketing agency in the DR","Web design, social media and campaigns for companies in the Dominican Republic."],["Web Express","webexpress.com.do","Fast, affordable websites | Web Express RD","Your website ready in 7 days with domain, hosting and email included."],["Dise\xF1os Colonial","disenoscolonial.do","Professional web design in the Colonial Zone","Custom websites for restaurants, hotels and shops."],["Studio Ozama","studioozama.com","Studio Ozama | Branding and web development","Brand identity and web development for brands that want to grow."],["Click Santo Domingo","clicksd.com.do","Online store design in Santo Domingo","Online stores with local payments and nationwide shipping."],["Marca Digital","marcadigital.do","Marca Digital: SEO agency in the Dominican Republic","Search rankings and Google Ads campaigns for small businesses."],["Sitio R\xE1pido","sitiorapido.do","Website templates for your business","Pick a template and publish your website today."]];function L(e){let t=e.querySelector(".seo-tasks"),r=e.querySelector(".serp-list");e.querySelector(".serp-meta").textContent="Simulation. About 1,240,000 results (0.41 seconds)";let o='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';t.innerHTML=$.map(i=>`<li><input type="checkbox" id="seo-${i.id}" data-id="${i.id}"><label for="seo-${i.id}"><span class="bx">${o}</span><b>${i.t}</b><em>+${i.up} ${i.up===1?"spot":"spots"}</em><small>${i.d}</small></label></li>`).join("");let p=new Set,u=()=>{let i=p.has("meta");return{me:!0,fav:"H",name:"Your site",url:"tuweb.do",title:i?"Web design in Santo Domingo, fast and optimized | Your site":"Home",desc:i?"Websites that load in under 2 seconds and show up on Google. Ask for your quote on WhatsApp and get it today.":"Welcome to our website. Here you will find information about us."}},n=()=>{let i=$.filter(a=>p.has(a.id)).reduce((a,l)=>a+l.up,0),f=Math.max(1,9-i),m=E.map(([a,l,s,c],d)=>({fav:a[0],name:a,url:l,title:s,desc:c,i:d}));m.splice(f-1,0,u()),r.innerHTML=m.map((a,l)=>{let s=a.me?"serp-me":`serp-${a.i}`,c=a.me&&p.has("schema");return`<li class="${a.me?"me":""}${c?" rich":""}" style="view-transition-name: ${s}">
          <span class="serp-pos">${l+1}</span>
          <span class="serp-site"><span class="serp-fav">${a.fav}</span><span>${a.name}<small>https://${a.url}</small></span></span>
          <span class="serp-t">${a.title}</span>
          ${c?'<span class="serp-stars">4.9 <span><i></i><i></i><i></i><i></i><i></i></span> 128 reviews, from RD$ 25,000</span>':""}
          <p class="serp-d">${a.desc}</p>
        </li>`}).join("")};t.addEventListener("change",i=>{let f=i.target.dataset.id;if(!f)return;i.target.checked?p.add(f):p.delete(f);let m=e.querySelector(".serp"),a=(l=!0)=>{let s=r.querySelector("li.me");if(!s||m.scrollHeight<=m.clientHeight+2)return;let c=s.getBoundingClientRect().top-m.getBoundingClientRect().top+m.scrollTop-(m.clientHeight-s.offsetHeight)/2;m.scrollTo({top:Math.max(0,c),behavior:l&&!x.matches?"smooth":"auto"})};a(!1),document.startViewTransition&&!x.matches?document.startViewTransition(n).finished.then(()=>a()):(n(),a(!1))}),n()}var C=[{k:"lcp",name:"LCP",label:"Main content load",good:2500,poor:4e3,w:30,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"cls",name:"CLS",label:"Visual stability",good:.1,poor:.25,w:25,fmt:e=>e.toFixed(3)},{k:"inp",name:"INP",label:"Interaction response",good:200,poor:500,w:20,fmt:e=>`${Math.round(e)} ms`,wait:"Tap something on the page"},{k:"fcp",name:"FCP",label:"First visible content",good:1800,poor:3e3,w:15,fmt:e=>`${(e/1e3).toFixed(2)} s`},{k:"ttfb",name:"TTFB",label:"Server response",good:800,poor:1800,w:10,fmt:e=>`${Math.round(e)} ms`}],P=(e,t)=>t<=e.good?"good":t<=e.poor?"ni":"poor",D=(e,t)=>t<=e.good?100-t/e.good*10:t<=e.poor?90-(t-e.good)/(e.poor-e.good)*40:Math.max(0,50-(t-e.poor)/e.poor*50);function O(){let e=t=>{try{return CSS.supports(t)}catch{return!1}};return[["View Transitions","startViewTransition"in document,"startViewTransition()"],["Scroll-driven animations",e("animation-timeline: scroll()"),"animation-timeline"],["Parent selector",e("selector(:has(a))"),":has()"],["Container queries",e("container-type: inline-size"),"@container"],["Typed properties","registerProperty"in CSS,"@property"],["Native popover",Object.prototype.hasOwnProperty.call(HTMLElement.prototype,"popover"),"popover"],["Searchable hidden content","onbeforematch"in document.body,'hidden="until-found"'],["Color en OKLCH",e("color: color-mix(in oklch, red, blue)"),"color-mix()"],["Dot background without a graphics card",!!document.createElement("canvas").getContext("2d"),"canvas 2D"],["Reveal mask between screens",e("mask-image: radial-gradient(#000, transparent)"),"mask-image"],["Performance metrics",typeof PerformanceObserver<"u"&&(PerformanceObserver.supportedEntryTypes||[]).includes("event"),"PerformanceObserver"],["On-demand modules",!0,"import()"]]}function A(e){return b(e).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b/g,(t,r,o,p)=>r?o?`<span class="tk-prop">${r}</span>${o}`:`<span class="tk-str">${r}</span>`:`<span class="tk-num">${p}</span>`)}function H(e){let t=e.querySelector(".audit-metrics"),r=e.querySelector(".as-ring"),o=e.querySelector(".as-n");t.innerHTML=C.map(a=>`<li data-k="${a.k}"><span>${a.name}<i></i></span><b>...</b><small>${a.label}</small></li>`).join("");let p='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',u='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';e.querySelector(".audit-feats").innerHTML=O().map(([a,l,s])=>`<li class="${l?"y":"n"}">${l?p:u}<span>${a}</span><code>${b(s)}</code></li>`).join("");let n=document.querySelector('script[type="application/ld+json"]');if(n)try{e.querySelector(".ld-code").innerHTML=A(JSON.stringify(JSON.parse(n.textContent),null,2))}catch{e.querySelector(".ld-code").textContent=n.textContent.trim()}let i=0,f=0,m=a=>{cancelAnimationFrame(f);let l=i,s=performance.now(),c=d=>{let h=x.matches?1:Math.min(1,(d-s)/1400);i=Math.round(l+(a-l)*(1-Math.pow(1-h,3))),o.textContent=i,h<1&&(f=requestAnimationFrame(c))};f=requestAnimationFrame(c)};return v(a=>{let l=0,s=0;for(let d of C){let h=t.querySelector(`[data-k="${d.k}"]`),w=a[d.k];if(w==null){h.querySelector("b").textContent=d.wait?"Not measured":"...",d.wait&&(h.querySelector("small").textContent=`${d.label}. ${d.wait}.`),h.removeAttribute("data-s");continue}h.querySelector("b").textContent=d.fmt(w),h.querySelector("small").textContent=d.label,h.dataset.s=P(d,w),l+=D(d,w)*d.w,s+=d.w}if(!s)return;let c=Math.round(l/s);r.style.setProperty("--pct",c),r.style.setProperty("--ring",c>=90?"#0cce6b":c>=50?"#ffa400":"#ff4e42"),m(c)})}function j(e){let t=e.querySelector(".live"),r=e.querySelector(".audit");return y(t,M),y(e.querySelector(".seo"),L),y(r,H),y(e.querySelector(".web-wall"),o=>k(o,"web")),{}}export{j as init};
