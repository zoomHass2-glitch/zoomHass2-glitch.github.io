// Guion de la llamada de ejemplo de Lía: una llamada en frío de venta y calificación a una clínica
// dental, el tipo de negocio que más compra automatizaciones de citas. Este archivo es solo texto:
// lo leen la web (voz/llamada.js) y el generador de voces (herramientas/voces-llamada.mjs), así que
// cambiar una frase aquí y regenerar las voces basta para que todo siga sincronizado.
//
// t: lo que se ve en los subtítulos. v: lo que se manda a la voz, solo si cambia la pronunciación;
// debe tener las mismas palabras separadas por espacios que t, porque los subtítulos se encienden
// palabra a palabra con los tiempos del audio. cap: la frase abre ese capítulo.

export const CAPITULOS = {
  es: [
    { t: 'Apertura', n: 'Permiso explícito y honestidad: la guardia baja en la primera frase.' },
    { t: 'Problema', n: 'Hipótesis de problema, no presentación: se habla de ella, no de nosotros.' },
    { t: 'Descubrimiento', n: 'Preguntas de situación: los números los pone ella.' },
    { t: 'Impacto', n: 'Implicación: el problema, traducido a su propia moneda.' },
    { t: 'Demostración', n: 'Ella elige qué ver y la demostración responde a su dolor.' },
    { t: 'Objeción', n: 'Reencuadre: del precio al retorno.' },
    { t: 'Cierre', n: 'Cierre alternativo: dos opciones y ningún no.' }
  ],
  en: [
    { t: 'Opening', n: 'Explicit permission and honesty lower the guard in the first line.' },
    { t: 'Problem', n: 'A problem hypothesis, not a pitch: it is about her, not us.' },
    { t: 'Discovery', n: 'Situation questions: she supplies the numbers.' },
    { t: 'Impact', n: 'Implication: the problem, priced in her own currency.' },
    { t: 'Demo', n: 'She picks what to see, and the demo answers her pain.' },
    { t: 'Objection', n: 'Reframe: from price to return.' },
    { t: 'Close', n: 'Alternative close: two options, no room for a no.' }
  ]
};

// La persona a la que llama, tal como estaría en la lista de prospección, y lo que sale de la llamada
export const LEAD = {
  es: {
    nombre: 'Dra. Paola Méndez', corto: 'Paola', negocio: 'Clínica Dental Sonrisa', marca: ['Clínica Dental', 'Sonrisa'],
    ciudad: 'Santo Domingo', tel: '809 555 4417',
    dolor: 'Llamadas sin contestar y citas que no llegan', volumen: '30 por semana', ausencias: '2 de cada 10',
    decisor: 'Sí, es la dueña', impacto: 'RD$ 162,500 al mes', whatsapp: 'WhatsApp 809 555 4417',
    moneda: 'RD$ ', valor: 2500, semana: 37500, mes: 162500, nuevos: '50 %'
  },
  en: {
    nombre: 'Dr. Paula Mendez', corto: 'Paula', negocio: 'Bright Smile Dental', marca: ['Bright Smile', 'Dental'],
    ciudad: 'Miami', tel: '305 555 4417',
    dolor: 'Missed calls and patients who no-show', volumen: '30 a week', ausencias: '2 in 10',
    decisor: 'Yes, she owns it', impacto: '$16,250 a month', whatsapp: 'WhatsApp 305 555 4417',
    moneda: '$', valor: 250, semana: 3750, mes: 16250, nuevos: '50%'
  }
};

// Voces de ElevenLabs de la cuenta de Hassiel: Lía y la persona que contesta
export const VOCES = {
  es: { lia: '9Godp7dNohUvXk6qp0gS', tu: 'IeiHyO4UwOOUdKQ0HSDK' },
  en: { lia: 'OYTbf65OHHFELVut7v2H', tu: 'eVItLK1UvXctxuaRV2Oq' }
};

export const LINEAS = {
  es: [
    { id: 'l00', q: 'tu', cap: 0, t: '¿Aló?' },
    { id: 'l01', q: 'lia', t: 'Hola, ¿hablo con la doctora Paola Méndez?' },
    { id: 'l02', q: 'tu', t: 'Sí, con ella. ¿Quién habla?' },
    { id: 'l03', q: 'lia', t: 'Soy Lía, agente de voz de Hassiel Estilo. Sí, soy una inteligencia artificial, y esta llamada es la demostración. ¿Me das treinta segundos?' },
    { id: 'l04', q: 'tu', t: 'Bueno, a ver. Treinta segundos.' },
    { id: 'l05', q: 'lia', cap: 1, t: 'Gracias. Casi todas las clínicas me cuentan lo mismo: llamadas sin contestar en horas pico y pacientes que no llegan. ¿Te pasa?' },
    { id: 'l06', q: 'tu', t: 'Las dos cosas. La recepcionista no da abasto.' },
    { id: 'l07', q: 'lia', cap: 2, t: '¿Cuántas llamadas se quedan sin contestar en una semana normal?' },
    { id: 'l08', q: 'tu', t: 'Fácil, unas treinta.' },
    { id: 'l09', q: 'lia', t: '¿Y de cada diez citas, cuántas fallan?' },
    { id: 'l10', q: 'tu', t: 'Dos. A veces tres.' },
    { id: 'l11', q: 'lia', t: 'Última pregunta: ¿quién decide si la clínica prueba algo así?' },
    { id: 'l12', q: 'tu', t: 'Yo. La clínica es mía.' },
    { id: 'l13', q: 'lia', cap: 3,
      t: 'Hagamos la cuenta. Si la mitad de esas treinta llamadas son pacientes nuevos, a unos 2,500 pesos cada uno, pierdes 37,500 pesos por semana. Más de 160 mil al mes.',
      v: 'Hagamos la cuenta. Si la mitad de esas treinta llamadas son pacientes nuevos, a unos 2500 pesos cada uno, pierdes 37500 pesos por semana. Más de 160 mil al mes.' },
    { id: 'l14', q: 'tu', t: 'Visto así, es mucho dinero.' },
    { id: 'l15', q: 'lia', cap: 4, t: '¿Quieres ver lo que puedo hacer? Contesto tu WhatsApp a cualquier hora, confirmo cada cita por teléfono o recupero a los pacientes que dejaron de venir. ¿Qué te sirve más?' },
    { id: 'l16', q: 'tu', t: 'Lo de confirmar citas. Eso nos come la mañana.' },
    { id: 'l17', q: 'lia', t: 'Te lo enseño. Así llamaría a tu paciente Carlos: Hola, Carlos, soy Lía, de Clínica Sonrisa. ¿Te confirmo tu limpieza del jueves a las diez?' },
    { id: 'l18', q: 'tu', t: '¿Y si Carlos no puede ese día?' },
    { id: 'l19', q: 'lia', t: 'Le ofrezco dos huecos libres, se la muevo y le llega la confirmación por WhatsApp. Su hueco pasa a tu lista de espera.' },
    { id: 'l20', q: 'tu', cap: 5, t: 'Me gusta, pero eso debe costar un dineral.' },
    { id: 'l21', q: 'lia', t: 'Te entiendo. Con recuperar cinco citas al mes ya se paga solo, y hoy pierdes muchas más. Por eso Hassiel empieza con un diagnóstico gratis.' },
    { id: 'l22', q: 'lia', cap: 6, t: '¿Te viene mejor el miércoles a las tres o el jueves a las nueve?' },
    { id: 'l23', q: 'tu', t: 'El miércoles a las tres.' },
    { id: 'l24', q: 'lia', t: 'Listo: miércoles a las tres con Hassiel. Te llega la confirmación al WhatsApp que termina en 44 17, ¿correcto?' },
    { id: 'l25', q: 'tu', t: 'Correcto. Gracias.' },
    { id: 'l26', q: 'lia', t: 'Gracias a ti, doctora. Fueron más de treinta segundos, lo sé. ¡Que tengas buena tarde!' }
  ],
  en: [
    { id: 'l00', q: 'tu', cap: 0, t: 'Hello?' },
    { id: 'l01', q: 'lia', t: 'Hi, is this Dr. Paula Mendez?' },
    { id: 'l02', q: 'tu', t: 'Speaking. Who is this?' },
    { id: 'l03', q: 'lia', t: "I'm Lía, Hassiel Estilo's voice agent. Yes, I'm an AI, and this cold call is the demo. Can I have thirty seconds?" },
    { id: 'l04', q: 'tu', t: 'Okay, go ahead. Thirty seconds.' },
    { id: 'l05', q: 'lia', cap: 1, t: "Thanks. Almost every clinic tells me the same thing: calls nobody picks up at peak hours, and patients who don't show. Sound familiar?" },
    { id: 'l06', q: 'tu', t: "Both. My front desk can't keep up." },
    { id: 'l07', q: 'lia', cap: 2, t: 'How many calls go unanswered in a normal week?' },
    { id: 'l08', q: 'tu', t: 'Easily thirty.' },
    { id: 'l09', q: 'lia', t: 'And out of ten appointments, how many no-show?' },
    { id: 'l10', q: 'tu', t: 'Two. Sometimes three.' },
    { id: 'l11', q: 'lia', t: 'Last one: who decides if the clinic tries something like this?' },
    { id: 'l12', q: 'tu', t: "Me. It's my practice." },
    { id: 'l13', q: 'lia', cap: 3, t: "Let's do the math. If half of those thirty calls are new patients, at about $250 each, you're losing $3,750 a week. Over 16,000 a month." },
    { id: 'l14', q: 'tu', t: "Put that way, it's a lot of money." },
    { id: 'l15', q: 'lia', cap: 4, t: 'Want to see what I can do? I answer your WhatsApp around the clock, confirm every appointment by phone, or win back patients who stopped coming. What helps most?' },
    { id: 'l16', q: 'tu', t: 'Confirming appointments. That eats our whole morning.' },
    { id: 'l17', q: 'lia', t: "Let me show you. Here's how I'd call your patient Carlos: Hi Carlos, it's Lía from Bright Smile. Can I confirm your cleaning on Thursday at ten?" },
    { id: 'l18', q: 'tu', t: "And if Carlos can't make it?" },
    { id: 'l19', q: 'lia', t: 'I offer him two open slots, move it myself, and he gets the confirmation on WhatsApp. His old slot goes to your waitlist.' },
    { id: 'l20', q: 'tu', cap: 5, t: 'I like it, but that must cost a fortune.' },
    { id: 'l21', q: 'lia', t: "I get it. Win back five appointments a month and it pays for itself, and today you're losing far more. That's why Hassiel starts with a free diagnosis." },
    { id: 'l22', q: 'lia', cap: 6, t: 'Does Wednesday at three or Thursday at nine work better?' },
    { id: 'l23', q: 'tu', t: 'Wednesday at three.' },
    { id: 'l24', q: 'lia', t: 'Done: Wednesday at three with Hassiel. The confirmation goes to the WhatsApp ending in 44 17, right?' },
    { id: 'l25', q: 'tu', t: 'Right. Thanks.' },
    { id: 'l26', q: 'lia', t: 'Thank you, doctor. That was more than thirty seconds, I know. Have a great afternoon!' }
  ]
};
