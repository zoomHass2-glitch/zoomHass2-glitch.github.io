// Cuatro escenarios de automatizacion. Coordenadas en unidades del lienzo n8n
// (rejilla de 16 px). El primero reproduce la plantilla 8251 de n8n
// (agente de WhatsApp que entiende texto, notas de voz e imagenes).

const AGENT_AI = [
  { t: 'model', label: 'Chat Model', req: true, x: 40 },
  { t: 'memory', label: 'Memory', x: 148 },
  { t: 'tool', label: 'Tool', x: 204 },
];
const TOOLS_AI = [{ t: 'tool', label: 'Tools', x: 184 }];

export const WORKFLOWS = [
  {
    id: 'whatsapp',
    tab: 'Agente de WhatsApp',
    title: 'Agente de WhatsApp con IA',
    device: 'wa',
    blurb: 'Un asistente que atiende a tus clientes por WhatsApp a cualquier hora. Entiende texto, notas de voz e imágenes, consulta tu catálogo, recuerda la conversación y prepara cotizaciones sin que nadie toque el teléfono.',
    chips: ['Texto, voz e imagen', 'Memoria de conversación', 'Consulta el catálogo', 'Cotiza en PDF'],
    nodes: [
      { id: 'trigger', name: 'WhatsApp Trigger', icon: 'whatsapp', x: 368, y: 240, kind: 'trigger' },
      { id: 'switch', name: 'Tipo de mensaje', icon: 'switch', x: 592, y: 208, sub: 'mode: Rules', outputs: ['Texto', 'Audio', 'Imagen', 'Otro'] },
      { id: 'audioUrl', name: 'Obtener URL del audio', icon: 'http', x: 816, y: 32, sub: 'GET: https://graph.facebook.com/v22.0/' },
      { id: 'audioFile', name: 'Descargar audio', icon: 'http', x: 1040, y: 32, sub: 'GET: {{ $json.url }}' },
      { id: 'transcribe', name: 'Transcribir nota de voz', icon: 'gemini', x: 1264, y: 32, kind: 'configurable', sub: 'audio: transcribe', ai: TOOLS_AI },
      { id: 'imgUrl', name: 'Obtener URL de la imagen', icon: 'http', x: 816, y: 320, sub: 'GET: https://graph.facebook.com/v22.0/' },
      { id: 'imgFile', name: 'Descargar imagen', icon: 'http', x: 1040, y: 320, sub: 'GET: {{ $json.url }}' },
      { id: 'analyze', name: 'Analizar imagen', icon: 'gemini', x: 1264, y: 320, kind: 'configurable', sub: 'image: analyze', ai: TOOLS_AI },
      { id: 'other', name: 'Formato no soportado', icon: 'whatsapp', x: 816, y: 512, sub: 'message: send' },
      { id: 'merge', name: 'Unificar mensaje', icon: 'aggregate', x: 1488, y: 176 },
      { id: 'agent', name: 'Agente de ventas', icon: 'agent', x: 1776, y: 176, kind: 'configurable', ai: AGENT_AI },
      { id: 'gemini', name: 'Google Gemini Chat Model', icon: 'google', x: 1776, y: 400, kind: 'configuration', out: { t: 'model', label: 'Model' } },
      { id: 'memory', name: 'Simple Memory', icon: 'memory', x: 1968, y: 400, kind: 'configuration', out: { t: 'memory', label: 'Memory' } },
      { id: 'sheets', name: 'Consultar catálogo', icon: 'sheets', x: 2160, y: 400, kind: 'configuration', sub: 'read: sheet', out: { t: 'tool', label: '' } },
      { id: 'docs', name: 'Crear cotización', icon: 'docs', x: 2352, y: 400, kind: 'configuration', sub: 'create: document', out: { t: 'tool', label: '' } },
      { id: 'clean', name: 'Limpiar respuesta', icon: 'code', x: 2176, y: 176 },
      { id: 'send', name: 'Enviar respuesta', icon: 'whatsapp', x: 2400, y: 176, sub: 'message: send' },
    ],
    edges: [
      'trigger > switch', 'switch.0 > merge', 'switch.1 > audioUrl', 'audioUrl > audioFile', 'audioFile > transcribe', 'transcribe > merge',
      'switch.2 > imgUrl', 'imgUrl > imgFile', 'imgFile > analyze', 'analyze > merge', 'switch.3 > other',
      'merge > agent', 'agent > clean', 'clean > send',
      'gemini ~ agent.model', 'memory ~ agent.memory', 'sheets ~ agent.tool', 'docs ~ agent.tool',
    ],
    runs: [
      {
        label: 'Mensaje de texto',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('trigger', () => d.waSend({ text: 'Hola! Tienen el anillo de zafiros en talla 7?' }));
          await exec('switch', { ms: 3, out: [0] });
          await exec('merge', { ms: 5 });
          d.waTyping(true);
          await exec('agent', { ms: 3412, sub: [['memory', 6], ['gemini', 1520, 1184], ['sheets', 412], ['gemini', 1310, 1342], ['memory', 4]] });
          await exec('clean', { ms: 14 });
          await exec('send', { ms: 486, after: () => d.waReceive('¡Hola! Sí, el anillo de zafiros está disponible en talla 7. Precio: RD$ 18,500. ¿Quieres que te prepare una cotización?') });
        },
      },
      {
        label: 'Nota de voz',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('trigger', () => d.waSend({ audio: '0:06' }));
          await exec('switch', { ms: 3, out: [1] });
          await exec('audioUrl', { ms: 231 });
          await exec('audioFile', { ms: 388 });
          await exec('transcribe', { ms: 1840, tokens: 312 });
          await exec('merge', { ms: 5 });
          d.waTyping(true);
          await exec('agent', { ms: 4120, sub: [['memory', 7], ['gemini', 1390, 1460], ['docs', 980], ['gemini', 1180, 1622], ['memory', 5]] });
          await exec('clean', { ms: 12 });
          await exec('send', {
            ms: 512,
            after: async () => {
              await d.waReceive('Listo. Te preparé la cotización del anillo de zafiros en oro blanco: RD$ 21,900. Aquí la tienes:');
              await d.waReceive('', 'Cotizacion-anillo-zafiros.pdf');
            },
          });
        },
      },
      {
        label: 'Imagen',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('trigger', () => d.waSend({ image: 'assets/img/anillo-solitario-diamante-render-3d.webp', text: '¿Tienen algo parecido a este?' }));
          await exec('switch', { ms: 3, out: [2] });
          await exec('imgUrl', { ms: 204 });
          await exec('imgFile', { ms: 451 });
          await exec('analyze', { ms: 2210, tokens: 958 });
          await exec('merge', { ms: 6 });
          d.waTyping(true);
          await exec('agent', { ms: 3650, sub: [['memory', 6], ['gemini', 1460, 1710], ['sheets', 398], ['gemini', 1290, 1875], ['memory', 4]] });
          await exec('clean', { ms: 13 });
          await exec('send', { ms: 470, after: () => d.waReceive('Es un solitario con halo y piedra central redonda. Tenemos 3 modelos parecidos desde RD$ 24,900. ¿Te envío las fotos?') });
        },
      },
      {
        label: 'Ubicación (no soportado)',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('trigger', () => d.waSend({ loc: 'Av. San Vicente de Paúl, Santo Domingo Este' }));
          await exec('switch', { ms: 2, out: [3] });
          await exec('other', { ms: 433, after: () => d.waReceive('Por ahora puedo leer texto, notas de voz e imágenes. ¿Me lo escribes o me mandas un audio?') });
        },
      },
    ],
  },
  {
    id: 'leads',
    tab: 'Captación de leads',
    title: 'Captación y calificación de leads',
    device: 'form',
    blurb: 'Cada formulario de tu web llega a un agente que califica al cliente, lo busca en el CRM y decide: si es un lead caliente lo registra y avisa a ventas al instante; si no, le envía una guía y lo deja en una lista de seguimiento.',
    chips: ['Formulario web', 'Calificación con IA', 'CRM al día', 'Aviso inmediato a ventas'],
    nodes: [
      { id: 'webhook', name: 'Formulario web', icon: 'webhook', x: 0, y: 208, kind: 'trigger' },
      { id: 'set', name: 'Normalizar datos', icon: 'set', x: 224, y: 208, sub: 'manual' },
      { id: 'agent', name: 'Calificar lead', icon: 'agent', x: 448, y: 208, kind: 'configurable', ai: AGENT_AI },
      { id: 'openai', name: 'OpenAI Chat Model', icon: 'openai', x: 448, y: 432, kind: 'configuration', out: { t: 'model', label: 'Model' } },
      { id: 'crm', name: 'Buscar en CRM', icon: 'hubspot', x: 640, y: 432, kind: 'configuration', sub: 'search: contact', out: { t: 'tool', label: '' } },
      { id: 'if', name: '¿Lead caliente?', icon: 'if', x: 784, y: 208, outputs: ['true', 'false'] },
      { id: 'upsert', name: 'Crear contacto', icon: 'hubspot', x: 1008, y: 96, sub: 'upsert: contact' },
      { id: 'slack', name: 'Avisar a ventas', icon: 'slack', x: 1232, y: 96, sub: 'post: message' },
      { id: 'gmail', name: 'Enviar guía gratis', icon: 'gmail', x: 1008, y: 320, sub: 'send: message' },
      { id: 'list', name: 'Lista de seguimiento', icon: 'sheets', x: 1232, y: 320, sub: 'append: sheet' },
      { id: 'respond', name: 'Responder al formulario', icon: 'respond', x: 1456, y: 208 },
    ],
    edges: [
      'webhook > set', 'set > agent', 'agent > if', 'if.0 > upsert', 'upsert > slack', 'slack > respond',
      'if.1 > gmail', 'gmail > list', 'list > respond', 'openai ~ agent.model', 'crm ~ agent.tool',
    ],
    runs: [
      {
        label: 'Lead caliente',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('webhook', () => d.formFill({ nombre: 'Laura Méndez', correo: 'laura.mendez@example.com', empresa: 'Clínica Dental Sonrisa', mensaje: 'Queremos un chatbot que agende citas por WhatsApp. Presupuesto aprobado.' }));
          await exec('set', { ms: 4 });
          await exec('agent', { ms: 2870, sub: [['openai', 1210, 902], ['crm', 366], ['openai', 990, 1088]] });
          await exec('if', { ms: 2, out: [0] });
          await exec('upsert', { ms: 512 });
          await exec('slack', { ms: 388, after: () => d.notify({ app: 'Slack', icon: 'assets/icons/n8n/slack.svg', title: '#ventas: lead caliente', body: 'Laura Méndez, Clínica Dental Sonrisa. Puntuación 92/100. Quiere un chatbot de citas.' }) });
          await exec('respond', { ms: 3, after: () => d.formDone('¡Gracias, Laura! Te escribimos por WhatsApp en menos de 5 minutos.') });
        },
      },
      {
        label: 'Lead frío',
        run: async ({ trigger, exec, device: d }) => {
          await trigger('webhook', () => d.formFill({ nombre: 'Carlos Peña', correo: 'carlos.p@example.com', empresa: '-', mensaje: 'Solo estoy mirando precios, gracias.' }));
          await exec('set', { ms: 3 });
          await exec('agent', { ms: 2310, sub: [['openai', 1080, 846], ['crm', 341], ['openai', 860, 934]] });
          await exec('if', { ms: 2, out: [1] });
          await exec('gmail', { ms: 640, after: () => d.notify({ app: 'Gmail', icon: 'assets/icons/n8n/gmail.svg', title: 'Tu guía: 10 procesos que puedes automatizar hoy', body: 'Hola Carlos, aquí tienes la guía que te prometimos.' }) });
          await exec('list', { ms: 455 });
          await exec('respond', { ms: 3, after: () => d.formDone('¡Gracias, Carlos! Te enviamos una guía a tu correo.') });
        },
      },
    ],
  },
  {
    id: 'contenido',
    tab: 'Contenido en redes',
    title: 'Publicación automática en Instagram',
    device: 'social',
    blurb: 'Cada mañana el flujo lee el calendario de contenido, escribe el texto de cada publicación con IA, toma el render correspondiente de Drive y lo publica en Instagram. Al terminar, te deja un resumen en Slack.',
    chips: ['Calendario en Sheets', 'Textos con IA', 'Bucle por publicación', 'Resumen diario'],
    nodes: [
      { id: 'schedule', name: 'Todos los días 8:00', icon: 'schedule', x: 0, y: 208, kind: 'trigger' },
      { id: 'sheets', name: 'Leer calendario', icon: 'sheets', x: 224, y: 208, sub: 'read: sheet' },
      { id: 'loop', name: 'Por cada post', icon: 'loop', x: 448, y: 208, outputs: ['done', 'loop'] },
      { id: 'write', name: 'Redactar caption', icon: 'openai', x: 720, y: 256, kind: 'configurable', sub: 'message: text', ai: TOOLS_AI },
      { id: 'drive', name: 'Descargar render', icon: 'drive', x: 1040, y: 256, sub: 'download: file' },
      { id: 'publish', name: 'Publicar en Instagram', icon: 'facebook', x: 1264, y: 256, sub: 'POST: /media_publish' },
      { id: 'wait', name: 'Pausa de 5 s', icon: 'wait', x: 1488, y: 256 },
      { id: 'slack', name: 'Resumen del día', icon: 'slack', x: 720, y: 48, sub: 'post: message' },
    ],
    edges: ['schedule > sheets', 'sheets > loop', 'loop.1 > write', 'write > drive', 'drive > publish', 'publish > wait', 'wait > loop', 'loop.0 > slack'],
    runs: [
      {
        label: 'Tres publicaciones',
        run: async ({ exec, device: d }) => {
          d.socialReset();
          await exec('schedule', { ms: 1, vis: 700 });
          await exec('sheets', { ms: 640, items: 3 });
          const posts = [
            ['assets/img/anillo-plata-diamante-perfil-render-3d.webp', 'Plata y diamantes. Para quien no pasa desapercibido.'],
            ['assets/img/banda-diamantes-engastados-render-3d.webp', 'Banda con piedras engastadas una a una.'],
            ['assets/img/piedra-central-con-garras-render-3d.webp', 'La piedra central, vista de cerca.'],
          ];
          for (let i = 0; i < posts.length; i++) {
            await exec('loop', { ms: 2, out: [1] });
            d.socialGenerating(i);
            await exec('write', { ms: 1780, tokens: 412 + i * 37 });
            await exec('drive', { ms: 734 });
            await exec('publish', { ms: 1206, after: () => d.socialPost(i, posts[i][0], posts[i][1]) });
            await exec('wait', { ms: 5003, vis: 1300, wait: true });
          }
          await exec('loop', { ms: 2, out: [0], items: 3 });
          await exec('slack', { ms: 402, after: () => d.notify({ app: 'Slack', icon: 'assets/icons/n8n/slack.svg', title: 'Resumen del día', body: '3 publicaciones en Instagram. Todo salió bien.' }) });
        },
      },
    ],
  },
  {
    id: 'facturas',
    tab: 'Facturas a contabilidad',
    title: 'Facturas del correo a la contabilidad',
    device: 'tg',
    blurb: 'Las facturas que llegan por correo se leen solas: la IA extrae proveedor, NCF, ITBIS y totales, el código valida que las cuentas cuadren, se guardan en la base de datos y en el libro de compras, y el contador recibe un aviso. Si falta el PDF, el flujo lo pide.',
    chips: ['Lectura de PDF', 'Extracción con IA', 'Validación de totales', 'Base de datos y Sheets'],
    nodes: [
      { id: 'mail', name: 'Nueva factura recibida', icon: 'gmail', x: 0, y: 208, kind: 'trigger' },
      { id: 'pdf', name: '¿Trae PDF?', icon: 'if', x: 224, y: 208, outputs: ['true', 'false'] },
      { id: 'extract', name: 'Leer PDF', icon: 'extract', x: 448, y: 96, sub: 'Extract From PDF' },
      { id: 'ai', name: 'Extraer datos', icon: 'openai', x: 672, y: 96, kind: 'configurable', sub: 'message: text', ai: TOOLS_AI },
      { id: 'code', name: 'Validar totales', icon: 'code', x: 976, y: 96 },
      { id: 'pg', name: 'Guardar en contabilidad', icon: 'postgres', x: 1200, y: 96, sub: 'insert' },
      { id: 'book', name: 'Libro de compras', icon: 'sheets', x: 1424, y: 96, sub: 'append: sheet' },
      { id: 'tg', name: 'Avisar al contador', icon: 'telegram', x: 1648, y: 96, sub: 'sendMessage: message' },
      { id: 'reply', name: 'Pedir el PDF', icon: 'gmail', x: 448, y: 352, sub: 'reply: message' },
    ],
    edges: ['mail > pdf', 'pdf.0 > extract', 'extract > ai', 'ai > code', 'code > pg', 'pg > book', 'book > tg', 'pdf.1 > reply'],
    runs: [
      {
        label: 'Factura con PDF',
        run: async ({ trigger, exec, device: d, sleep }) => {
          await trigger('mail', async () => {
            await sleep(600);
            await d.notify({ app: 'Gmail', icon: 'assets/icons/n8n/gmail.svg', title: 'Ferretería Central SRL', body: 'Factura B0100000123. Adjunto: factura_0123.pdf' });
            await sleep(1200);
          });
          await exec('pdf', { ms: 2, out: [0] });
          await exec('extract', { ms: 318 });
          await exec('ai', { ms: 2460, tokens: 1460 });
          await exec('code', { ms: 21 });
          await exec('pg', { ms: 64 });
          await exec('book', { ms: 581 });
          await exec('tg', {
            ms: 377,
            after: () => d.tgReceive(['Factura registrada', 'Proveedor: Ferretería Central SRL', 'NCF: B0100000123', 'Subtotal: RD$ 10,550.85', 'ITBIS (18%): RD$ 1,899.15', 'Total: RD$ 12,450.00', 'Guardada en contabilidad y en el libro de compras.']),
          });
        },
      },
      {
        label: 'Factura sin PDF',
        run: async ({ trigger, exec, device: d, sleep }) => {
          await trigger('mail', async () => {
            await sleep(600);
            await d.notify({ app: 'Gmail', icon: 'assets/icons/n8n/gmail.svg', title: 'Distribuidora Caribe', body: 'Factura de marzo (sin adjunto)' });
            await sleep(1200);
          });
          await exec('pdf', { ms: 2, out: [1] });
          await exec('reply', { ms: 702, after: () => d.notify({ app: 'Gmail', icon: 'assets/icons/n8n/gmail.svg', title: 'Enviado: Re: Factura de marzo', body: 'Hola, ¿nos reenvías la factura en PDF? Gracias.' }) });
        },
      },
    ],
  },
];
