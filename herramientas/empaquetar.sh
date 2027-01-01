#!/bin/sh
# Empaqueta el JS y el CSS de la web en app/ (lo que carga index.html).
# El codigo fuente sigue en js/ y css/: se edita alli y se vuelve a ejecutar esto antes de publicar.
# - JS: main.js y todo lo que importa en un archivo de entrada, y cada seccion (import() dinamico) en su
#   propio trozo con lo que comparte aparte. Antes el navegador descubria 44 archivos en siete viajes seguidos.
# - index.html lleva un modulepreload por trozo (herramientas/precarga.mjs), que se reescribe aqui.
# - app/ esta a la misma profundidad que js/ y css/: las rutas relativas (../assets/...) siguen valiendo.
# - carga.js y los hilos (orbe, arco) son scripts clasicos: solo se minifican. El de las tarjetas
#   (anillos-worker.js) se empaqueta con lo que importa.
set -e
cd "$(dirname "$0")/.."
rm -rf app
npx -y esbuild@0.28.2 js/main.js --bundle --splitting --format=esm --minify --target=es2020 \
  --outdir=app --chunk-names=c-[hash] --external:../assets/* --log-level=warning
npx -y esbuild@0.28.2 js/carga.js js/orbe-worker.js js/arco-worker.js --minify --target=es2017 --outdir=app --log-level=warning
# el hilo de los lienzos de las tarjetas importa el dibujo que comparte con main.js (js/anillo.js)
npx -y esbuild@0.28.2 js/anillos-worker.js --bundle --format=iife --minify --target=es2020 --outdir=app --log-level=warning
npx -y esbuild@0.28.2 css/style.css css/portada.css css/n8n.css css/flow.css --minify --loader:.css=css \
  --outdir=app --log-level=warning
# index.html avisa de todos los trozos desde el principio (modulepreload): nada se descubre en cascada
node herramientas/precarga.mjs
# version inglesa (/en): en.html y app-en/ desde el diccionario de herramientas/ingles-textos.mjs
node herramientas/ingles.mjs
ls -la app app-en
