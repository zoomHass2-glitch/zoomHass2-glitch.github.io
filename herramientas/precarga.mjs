// Escribe en index.html un <link rel="modulepreload"> por cada trozo de app/: primero lo que main.js importa
// de forma fija y luego los trozos de las secciones (import() dinamico) con lo que estos importan.
// Sin esto el navegador descubria los trozos en cascada: los de main.js al leer main.js, y los de cada
// seccion al iniciarse la anterior. En un equipo lento eran varios segundos de pantalla de carga esperando
// a la red con el procesador parado. Los nombres llevan hash: se regenera en cada empaquetado.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const dir = new URL('../app/', import.meta.url), html = new URL('../index.html', import.meta.url);
const fijos = f => [...fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/(?:import|from)\s*"\.\/(c-[\w]+\.js)"/g)].map(m => m[1]);
const dinamicos = f => [...fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/import\(\s*"\.\/(c-[\w]+\.js)"\s*\)/g)].map(m => m[1]);
const orden = ['main.js'];
const meter = f => { for (const d of fijos(f)) if (!orden.includes(d)) { orden.push(d); meter(d); } };
meter('main.js');
const nFijos = orden.length;
for (let i = 0; i < orden.length; i++) for (const d of dinamicos(orden[i])) if (!orden.includes(d)) { orden.push(d); meter(d); }
// main.js sigue avisado en la cabecera, como siempre. El resto va detras del script de la pantalla de carga
// (app/carga.js, que bloquea la lectura de la pagina): delante le quitaban conexion y la carga arrancaba
// segundos tarde. Los de las secciones, con prioridad baja: no compiten con estilos, retrato ni carga
const lineas = orden.slice(1,nFijos).map((f, i) => `<link rel="modulepreload" href="app/${f}"${i + 1 >= nFijos ? ' fetchpriority="low"' : ''}>`).join('\n');
let s = fs.readFileSync(html, 'utf8');
// las huellas de la version anterior se quitan antes de buscar los anclajes
s = s.replace(/(app\/[\w.-]+\.(?:js|css))\?v=[0-9a-f]+/g, '$1');
s = s.replace(/^[ \t]*<!-- precarga: herramientas\/precarga\.mjs -->[\s\S]*?<!-- \/precarga -->\n?/gm, '');
if (!s.includes('<link rel="modulepreload" href="app/main.js">')) s = s.replace('<link rel="stylesheet" href="app/flow.css">', '<link rel="stylesheet" href="app/flow.css">\n<link rel="modulepreload" href="app/main.js">');
const ancla = '<script src="app/carga.js"></script>';
if (!s.includes(ancla) || !s.includes('<link rel="modulepreload" href="app/main.js">')) throw new Error('index.html: no encuentro el sitio de la precarga');
s = s.replace(ancla, `${ancla}\n  <!-- precarga: herramientas/precarga.mjs -->\n${lineas}\n  <!-- /precarga -->`);
// los archivos sin hash en el nombre (entrada, carga y estilos) llevan una huella de su contenido: asi se pueden
// guardar en cache un ano (vercel.json) y una version nueva nunca se mezcla con trozos de la anterior
const huella = f => createHash('sha256').update(fs.readFileSync(new URL(f, dir))).digest('hex').slice(0, 10);
s = s.replace(/(["'])app\/(main\.js|carga\.js|style\.css|portada\.css|n8n\.css|flow\.css)\1/g, (m, q, f) => `${q}app/${f}?v=${huella(f)}${q}`);
fs.writeFileSync(html, s);
console.log(`precarga: ${orden.length} modulos (${nFijos} de main.js)`);
