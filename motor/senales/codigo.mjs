// Área 6: Código y rastro técnico (huellas reales de generadores IA, sopa Tailwind, puntos animate-pulse, favicon genérico)

const HUELLAS_GENERADORES = [
  {
    propios: ['lovable.dev', 'lovable.app', 'gptengineer.app'],
    test: (html, meta, og) =>
      /\bdata-lov-id=|\bcdn\.gpteng\.co\b|lovable-badge/i.test(html) ||
      /lovable|gptengineer/i.test(meta) ||
      /lovable\.app\/opengraph|storage\.googleapis\.com\/gpt-engineer/i.test(og),
    nombre: 'Lovable / GPT Engineer',
  },
  {
    propios: ['v0.dev', 'v0.app'],
    test: (html, meta) => /\bdata-v0-t=|\bv0-built\b|\b__v0_/i.test(html) || /\bv0\b/i.test(meta),
    nombre: 'v0 by Vercel',
  },
  {
    propios: ['bolt.new', 'stackblitz.com'],
    test: (html, meta, og) => /\bbolt-badge\b|bolt\.new\/~/i.test(html) || /bolt\.new/i.test(meta) || /bolt\.new/i.test(og),
    nombre: 'Bolt.new',
  },
  {
    propios: ['replit.com'],
    test: (html, meta) => /replit-dev-banner|__replco/i.test(html) || /replit/i.test(meta),
    nombre: 'Replit Agent',
  },
];

export function detectarCodigo(datos) {
  const senales = [];
  const html = datos.rawHtml || '';
  const host = (datos.hostname || '').replace(/^www\./, '');
  const meta = datos.generatorMeta || '';
  const og = datos.ogImage || '';

  // 1. Huella directa de generador de webs por IA (ignorando el propio dominio comercial de la herramienta)
  const detectados = HUELLAS_GENERADORES.filter(
    (g) => !g.propios.some((d) => host === d || host.endsWith(`.${d}`)) && g.test(html, meta, og)
  );
  if (detectados.length >= 1) {
    const nombres = detectados.map((d) => d.nombre).join(', ');
    senales.push({
      id: 'huella-generador-ia',
      area: 'codigo',
      peso: 22,
      gravedad: 'alta',
      donde: 'HTML / meta / data-*',
      cita: nombres,
      titulo: {
        en: `Direct AI builder fingerprint (${nombres})`,
        es: `Rastro directo de generador IA (${nombres})`,
      },
      quePasa: {
        en: `Found builder DOM markers or generated metadata belonging to ${nombres}.`,
        es: `El DOM o los metadatos contienen marcadores propios del generador ${nombres}.`,
      },
      porQue: {
        en: 'Tools like Lovable, v0 and Bolt leave explicit DOM markers (such as data-lov-id or data-v0-t) or default OpenGraph cards behind.',
        es: 'Herramientas como Lovable, v0 o Bolt dejan atributos explícitos en el DOM (como data-lov-id o data-v0-t) o tarjetas OpenGraph por defecto.',
      },
      comoArreglar: {
        en: 'Strip generator attributes/badges and customize the components, structure and copy beyond the generated draft.',
        es: 'Limpia los atributos del generador y rehace componentes, estructura y textos más allá del borrador automático.',
      },
    });
  }

  // 2. Sopa de utilidades Tailwind con clases típicas de prompt IA
  if (datos.mediaClasesPorElemento >= 6.5 && datos.tailwindHits >= 4) {
    senales.push({
      id: 'sopa-clases-tailwind-ia',
      area: 'codigo',
      peso: 11,
      gravedad: 'media',
      donde: 'class="bg-gradient-to-… backdrop-blur-…"',
      cita: `${datos.mediaClasesPorElemento} classes/el · ${datos.tailwindHits} AI utility hits`,
      titulo: {
        en: 'Heavy AI-style Tailwind utility soup',
        es: 'Sopa de utilidades Tailwind con patrón de prompt IA',
      },
      quePasa: {
        en: `Average of ${datos.mediaClasesPorElemento} classes per element with ${datos.tailwindHits} gradient/blur/white-border utility stacks.`,
        es: `Media de ${datos.mediaClasesPorElemento} clases por elemento con ${datos.tailwindHits} combinaciones típicas de degradado, blur y borde blanco translúcido.`,
      },
      porQue: {
        en: 'LLMs pile long strings of Tailwind gradient, backdrop-blur and border-white/10 utilities onto almost every container.',
        es: 'Los LLM apilan largas cadenas de clases Tailwind de degradado, backdrop-blur y border-white/10 en casi cada contenedor.',
      },
      comoArreglar: {
        en: 'Simplify into a clean design token system and remove redundant visual effects from containers.',
        es: 'Simplifica hacia un sistema limpio de tokens y quita efectos decorativos repetidos en los contenedores.',
      },
    });
  }

  // 3. Puntitos decorativos con animate-pulse / animate-ping
  if (datos.puntosPulso.length >= 1) {
    const p = datos.puntosPulso[0];
    senales.push({
      id: 'punto-pulso-decorativo',
      area: 'codigo',
      peso: 7,
      gravedad: 'baja',
      rect: p.rect,
      donde: p.selector,
      cita: 'animate-pulse / animate-ping',
      titulo: {
        en: 'Pulsing status dot inside a badge',
        es: 'Puntito parpadeante (animate-pulse) dentro de una etiqueta',
      },
      quePasa: {
        en: `Found ${datos.puntosPulso.length} tiny pulsing dot(s) (animate-pulse / animate-ping).`,
        es: `Se detectaron ${datos.puntosPulso.length} puntito(s) parpadeantes (animate-pulse / animate-ping).`,
      },
      porQue: {
        en: 'The tiny pulsing dot next to "Available now" or "AI v2.0 Live" is a signature Tailwind-AI micro-trope.',
        es: 'El puntito parpadeante junto a «Disponible» o «Nuevo v2.0» es un micro-tic clásiquísimo de código generado con Tailwind.',
      },
      comoArreglar: {
        en: 'Remove synthetic pulsing animations unless they indicate real live telemetry.',
        es: 'Quita las animaciones de pulso falsas si no representan un estado real en vivo.',
      },
    });
  }

  // 4. Favicon ausente o de plantilla Vite/Next
  const fav = (datos.favicon || '').toLowerCase();
  if (!fav || /\/vite\.svg$|\/next\.svg$|\/react\.svg$|lovable\.app/.test(fav)) {
    senales.push({
      id: 'favicon-plantilla',
      area: 'codigo',
      peso: 6,
      gravedad: 'baja',
      donde: '<link rel="icon">',
      cita: fav || '(sin favicon / missing)',
      titulo: {
        en: 'Missing or default Vite/Next boilerplate favicon',
        es: 'Sin favicon propio o con el de plantilla (Vite/Next)',
      },
      quePasa: {
        en: fav ? `Still using boilerplate favicon: ${fav}.` : 'No custom favicon declared in the document head.',
        es: fav ? `Sigue usando un favicon de plantilla: ${fav}.` : 'No hay un favicon propio declarado en el <head>.',
      },
      porQue: {
        en: 'Quickly deployed AI prototypes routinely ship without replacing the starter favicon.',
        es: 'Los prototipos generados a toda prisa suelen publicarse sin cambiar el icono de pestaña por defecto.',
      },
      comoArreglar: {
        en: 'Add a real SVG/ICO brand mark in <link rel="icon">.',
        es: 'Añade el símbolo real de tu marca en <link rel="icon">.',
      },
    });
  }

  return senales;
}
