// Señales de copywriting y tics lingüísticos típicos de LLMs (EN + ES)

const FRASES_IA = [
  /\belevate your\b/i,
  /\bunlock the (full )?power\b/i,
  /\bseamless(ly)?\b/i,
  /\bcutting[- ]edge\b/i,
  /\bsupercharge your\b/i,
  /\btransform the way\b/i,
  /\bin today['’]s fast[- ]paced\b/i,
  /\brevolutioniz(e|ing)\b/i,
  /\bgame[- ]chang(er|ing)\b/i,
  /\bstreamline your workflow\b/i,
  /\bnext[- ]generation\b/i,
  /\bempower(ing)? teams\b/i,
  /\ball[- ]in[- ]one platform\b/i,
  /\bdelve into\b/i,
  /\bunleash\b/i,
  /\beffortless(ly)?\b/i,
  /\blleva tu .{1,30} al siguiente nivel\b/i,
  /\bpotencia tu\b/i,
  /\btransforma la manera\b/i,
  /\bsoluci[oó]n integral\b/i,
  /\bsin fisuras\b/i,
  /\bde [uú]ltima generaci[oó]n\b/i,
  /\bdesbloquea el (verdadero )?potencial\b/i,
  /\ben el mundo actual\b/i,
  /\boptimiza tu flujo de trabajo\b/i,
  /\brevoluciona\b/i,
];

// Sin \b pegado a rayas (—/–/-); cubre «no solo X, sino Y», «no solo X — es Y», «not just X — it's Y», «isn't just X — ...»
const PATRONES_ANTITESIS = [
  /\b(?:it['’]s\s+|is\s+)?not\s+just\s+[^.!?\n]{2,60}?(?:,\s*|\s*[—–:-]\s*|\s+)(?:it['’]s|is|but)\s+[\wáéíóúñ]+/gi,
  /\bisn['’]t\s+just\s+[^.!?\n]{2,60}?\s*[—–:-]\s*[\wáéíóúñ]+/gi,
  /\bno\s+(?:es\s+)?solo\s+[^.!?\n]{2,60}?(?:,\s*|\s*[—–:-]\s*)\s*(?:sino|es)\s+[\wáéíóúñ]+/gi,
];

const NOMBRES_FICTICIOS_IA = [
  'sarah chen',
  'marcus vance',
  'elena rostova',
  'alex rivera',
  'emily carter',
  'david kim',
  'maya patel',
  "liam o'connor",
  'acme corp',
  'techflow',
  'nexaflow',
  'synthetix',
  'lumina ai',
  'velox',
  'aura ai',
];

export function detectarTexto(datos) {
  const senales = [];
  const texto = datos.textoVisible || '';
  if (datos.palabras < 25) return senales;

  const encontradas = [];
  for (const rx of FRASES_IA) {
    const m = texto.match(rx);
    if (m) encontradas.push(m[0]);
  }
  if (encontradas.length >= 2) {
    const peso = Math.min(20, 8 + encontradas.length * 3);
    senales.push({
      id: 'cliches-copy-ia',
      area: 'texto',
      peso,
      gravedad: encontradas.length >= 4 ? 'alta' : 'media',
      cita: encontradas.slice(0, 5).map((f) => `"${f}"`).join(' · '),
      titulo: {
        en: 'AI marketing clichés in the copy',
        es: 'Muletillas de marketing de IA en los textos',
      },
      quePasa: {
        en: `Found ${encontradas.length} classic LLM buzzwords/phrases: ${encontradas.slice(0, 4).join(', ')}.`,
        es: `Aparecen ${encontradas.length} frases hechas típicas de LLM: ${encontradas.slice(0, 4).join(', ')}.`,
      },
      porQue: {
        en: 'Models repeat the same abstract verbs ("elevate", "unlock", "seamless", "supercharge") instead of describing what the product actually does.',
        es: 'Los modelos repiten los mismos verbos vacíos («potencia», «transforma», «sin fisuras», «elevate») en vez de explicar qué hace el negocio.',
      },
      comoArreglar: {
        en: 'Rewrite those lines in plain language: say what you make, for whom, and one concrete fact.',
        es: 'Reescribe esas frases como hablarías con un cliente: qué haces, para quién y un dato concreto.',
      },
    });
  }

  const antitesis = [];
  for (const rx of PATRONES_ANTITESIS) {
    for (const m of texto.matchAll(rx)) antitesis.push(m[0]);
  }
  if (antitesis.length >= 1) {
    senales.push({
      id: 'antitesis-no-solo',
      area: 'texto',
      peso: Math.min(12, 6 + antitesis.length * 3),
      gravedad: 'media',
      cita: antitesis.slice(0, 2).join(' · '),
      titulo: {
        en: 'Repeated "Not just X — it\'s Y" AI phrasing',
        es: 'Estructura repetida «No solo X — sino / es Y»',
      },
      quePasa: {
        en: `Detected the LLM antithesis cadence: "${antitesis[0].slice(0, 90)}".`,
        es: `Se detectó la cadencia retórica típica de IA: «${antitesis[0].slice(0, 90)}».`,
      },
      porQue: {
        en: 'ChatGPT and Claude lean heavily on "It\'s not just X — it\'s Y" to sound persuasive.',
        es: 'ChatGPT y Claude abusan del «No solo X — es / sino Y» para sonar persuasivos.',
      },
      comoArreglar: {
        en: 'State what it is directly in one short sentence without the contrast formula.',
        es: 'Di directamente qué es en una frase corta sin el truco de contraste.',
      },
    });
  }

  const emDashes = (texto.match(/—/g) || []).length;
  const ratioDash = (emDashes / Math.max(100, datos.palabras)) * 1000;
  if (emDashes >= 5 && ratioDash >= 10) {
    senales.push({
      id: 'abuso-rayas-largas',
      area: 'texto',
      peso: 7,
      gravedad: 'baja',
      cita: `${emDashes} × "—"`,
      titulo: {
        en: 'Heavy em-dash (—) punctuation cadence',
        es: 'Abuso de rayas largas (—) en el texto',
      },
      quePasa: {
        en: `Found ${emDashes} em-dashes in ${datos.palabras} words (${ratioDash.toFixed(1)} per 1,000 words).`,
        es: `Hay ${emDashes} rayas largas (—) en ${datos.palabras} palabras (${ratioDash.toFixed(1)} por cada 1.000).`,
      },
      porQue: {
        en: 'Unedited LLM prose overuses em-dashes to glue clauses together far more than typical web copy.',
        es: 'Los textos generados sin editar abusan de la raya larga (—) mucho más que la redacción web normal.',
      },
      comoArreglar: {
        en: 'Split long clauses into crisp periods and commas.',
        es: 'Corta las frases largas con puntos y comas normales.',
      },
    });
  }

  const textoLower = texto.toLowerCase();
  const nombresHallados = NOMBRES_FICTICIOS_IA.filter((n) => textoLower.includes(n));
  if (nombresHallados.length >= 1) {
    senales.push({
      id: 'nombres-ficticios-ia',
      area: 'texto',
      peso: 16,
      gravedad: 'alta',
      cita: nombresHallados.join(', '),
      titulo: {
        en: 'Classic AI placeholder names in copy/testimonials',
        es: 'Nombres ficticios clásicos de IA en testimonios o ejemplos',
      },
      quePasa: {
        en: `Found notorious LLM placeholder name(s): ${nombresHallados.join(', ')}.`,
        es: `Aparecen nombres de relleno muy típicos de IA: ${nombresHallados.join(', ')}.`,
      },
      porQue: {
        en: '"Sarah Chen", "Marcus Vance", "Elena Rostova" or "Acme Corp" are the exact names LLMs invent for fake testimonials.',
        es: '«Sarah Chen», «Marcus Vance», «Elena Rostova» o «Acme Corp» son los nombres exactos que inventan los LLM para testimonios falsos.',
      },
      comoArreglar: {
        en: 'Replace placeholder testimonials with real client quotes (with permission) or remove the testimonial section.',
        es: 'Sustitúyelos por reseñas reales de clientes (con permiso) o elimina la sección de testimonios.',
      },
    });
  }

  return senales;
}
