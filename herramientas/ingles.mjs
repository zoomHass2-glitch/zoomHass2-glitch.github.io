// Version inglesa de la web: en.html (servida en /en) con su propio paquete app-en/.
// 1. Copia js/ a herramientas/.en/js y le aplica el diccionario JS de herramientas/ingles-textos.mjs.
// 2. Empaqueta esa copia en app-en/ con las mismas opciones que app/ (herramientas/empaquetar.sh). Los
//    estilos y la pantalla de carga no llevan texto y se comparten: en.html usa app/*.css y app/carga.js.
// 3. Escribe en.html desde index.html (ya con su precarga): aplica el diccionario HTML, apunta a app-en/
//    y regenera la lista de modulepreload con las huellas de app-en.
// Avisa de cada par del diccionario que ya no aparece (el texto de la web cambio) y falla si falta alguno
// de los que sostienen la pagina (idioma, canonical, scripts).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { JS, HTML } from './ingles-textos.mjs';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const tmp = path.join(raiz, 'herramientas', '.en');
const sinUsar = [];

// del mas largo al mas corto: una frase no se rompe porque antes se tradujo una palabra suya
const ordenar = pares => [...pares].sort((a, b) => b[0].length - a[0].length);
const aplicar = (texto, pares, donde, cuenta) => {
  for (const [es, en] of pares) {
    const n = texto.split(es).length - 1;
    if (n) { texto = texto.split(es).join(en); cuenta.set(es, (cuenta.get(es) || 0) + n); }
  }
  return texto;
};

/* ---------- 1. JS traducido ---------- */
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(path.join(tmp, 'js'), { recursive: true });
const cuentaJS = new Map(), paresJS = ordenar(JS);
for (const f of fs.readdirSync(path.join(raiz, 'js'))) {
  const src = fs.readFileSync(path.join(raiz, 'js', f), 'utf8');
  fs.writeFileSync(path.join(tmp, 'js', f), f.endsWith('.js') ? aplicar(src, paresJS, f, cuentaJS) : src);
}
for (const [es] of JS) if (!cuentaJS.has(es)) sinUsar.push('JS  ' + es);

/* ---------- 2. paquete app-en ---------- */
fs.rmSync(path.join(raiz, 'app-en'), { recursive: true, force: true });
execSync(`npx -y esbuild@0.28.2 herramientas/.en/js/main.js --bundle --splitting --format=esm --minify --target=es2020 --outdir=app-en --chunk-names=c-[hash] --external:../assets/* --log-level=warning`, { cwd: raiz, stdio: 'inherit' });
// la copia vive dos carpetas mas abajo que js/, pero las rutas a ../assets van como externas, tal cual
fs.rmSync(tmp, { recursive: true, force: true });

/* ---------- 3. en.html ---------- */
const cuentaHTML = new Map();
let s = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
s = aplicar(s.replace(/\r\n/g, '\n'), ordenar(HTML), 'index.html', cuentaHTML);
for (const [es] of HTML) if (!cuentaHTML.has(es)) sinUsar.push('HTML ' + es.slice(0, 110));

// scripts y precarga de app-en (misma logica que herramientas/precarga.mjs)
const dir = path.join(raiz, 'app-en');
const leer = f => fs.readFileSync(path.join(dir, f), 'utf8');
const fijos = f => [...leer(f).matchAll(/(?:import|from)\s*"\.\/(c-[\w]+\.js)"/g)].map(m => m[1]);
const dinamicos = f => [...leer(f).matchAll(/import\(\s*"\.\/(c-[\w]+\.js)"\s*\)/g)].map(m => m[1]);
const orden = ['main.js'];
const meter = f => { for (const d of fijos(f)) if (!orden.includes(d)) { orden.push(d); meter(d); } };
meter('main.js');
const nFijos = orden.length;
for (let i = 0; i < orden.length; i++) for (const d of dinamicos(orden[i])) if (!orden.includes(d)) { orden.push(d); meter(d); }
const lineas = orden.slice(1,nFijos).map((f, i) => `<link rel="modulepreload" href="app-en/${f}"${i + 1 >= nFijos ? ' fetchpriority="low"' : ''}>`).join('\n');
const huella = createHash('sha256').update(leer('main.js')).digest('hex').slice(0, 10);
const antes = s;
s = s.replace(/<!-- precarga: herramientas\/precarga\.mjs -->[\s\S]*?<!-- \/precarga -->/, `<!-- precarga: herramientas/ingles.mjs -->\n${lineas}\n  <!-- /precarga -->`);
s = s.replace(/app\/main\.js\?v=[0-9a-f]+/g, `app-en/main.js?v=${huella}`);
if (s === antes || !s.includes(`app-en/main.js?v=${huella}`) || /modulepreload" href="app\/c-/.test(s)) throw new Error('en.html: no encuentro la precarga o el script de index.html');

// lo que la pagina necesita si o si
const exigidos = ['<html lang="en">', 'href="https://hassielestilo.com/en">', '<a class="lang" href="/"'];
for (const e of exigidos) if (!s.includes(e)) throw new Error('en.html: falta ' + e);
fs.writeFileSync(path.join(raiz, 'en.html'), s);

console.log(`ingles: ${cuentaJS.size}/${JS.length} textos JS y ${cuentaHTML.size}/${HTML.length} HTML aplicados, app-en con ${orden.length} modulos`);
if (sinUsar.length) console.log('Sin encontrar (revisar el diccionario):\n  ' + sinUsar.join('\n  '));
