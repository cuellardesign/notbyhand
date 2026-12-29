// Área 2: Tipografía (fuentes default de IA, pastilla sobre H1, serif cursiva de una palabra, emojis, micro-eyebrows)
import { esFuenteDefaultIA, esFuenteSistema, limpiarNombreFuente } from '../fuentes.mjs';

const EMOJI_DECORATIVO = /[✨🚀⚡🔥💡🎯🛡️📈🤖💎🌟🧠⚙️]/u;

export function detectarTipografia(datos) {
  const senales = [];

  // 1. Pill badge encima del H1
  if (datos.pillSobreH1) {
    senales.push({
      id: 'pastilla-sobre-h1',
      area: 'tipografia',
      peso: 11,
      gravedad: 'media',
      rect: datos.pillSobreH1.rect,
      donde: datos.pillSobreH1.selector,
      cita: datos.pillSobreH1.text,
      titulo: {
        en: 'Floating pill badge right above the H1',
        es: 'Pastilla decorativa flotando encima del H1',
      },
      quePasa: {
        en: `Found a rounded pill badge directly above the main headline: "${datos.pillSobreH1.text}".`,
        es: `Hay una cápsula redondeada justo encima del titular principal: «${datos.pillSobreH1.text}».`,
      },
      porQue: {
        en: 'The tiny rounded pill ("✨ Introducing…" / "AI-Powered") above a centered H1 is the universal opening of AI-generated landings.',
        es: 'La pastillita redondeada («✨ Nuevo…» / «Impulsado por IA») sobre el H1 es el arranque idéntico de casi todas las landings de IA.',
      },
      comoArreglar: {
        en: 'Delete the pill container and let the headline open the page cleanly on its own.',
        es: 'Quita la cápsula decorativa y deja que el titular abra la página con fuerza por sí solo.',
      },
    });
  }

  // 2. Tipografía por defecto de IA sin pareja expresiva (limpiando hashes tipo __Inter_a1b2c3)
  const todasFuentes = [...(datos.familiasFuentes || []), ...(datos.fuentesCargadas || [])];
  const primeraDefault = todasFuentes.find((f) => esFuenteDefaultIA(f));
  const tieneOtraExpresiva = todasFuentes.some((f) => !esFuenteDefaultIA(f) && !esFuenteSistema(f));
  if (primeraDefault && !tieneOtraExpresiva) {
    const nombreLimpio = limpiarNombreFuente(primeraDefault);
    senales.push({
      id: 'tipografia-default-ia',
      area: 'tipografia',
      peso: 8,
      gravedad: 'baja',
      rect: datos.h1?.rect || null,
      donde: datos.h1?.selector || 'body',
      cita: nombreLimpio,
      titulo: {
        en: `Default AI font (${nombreLimpio}) with no expressive pairing`,
        es: `Tipografía por defecto de IA (${nombreLimpio}) sin contraste`,
      },
      quePasa: {
        en: `The entire page uses ${nombreLimpio} without a distinctive display typeface.`,
        es: `Toda la página usa ${nombreLimpio} sin combinarla con una fuente display con carácter.`,
      },
      porQue: {
        en: 'Inter, Space Grotesk, Geist and Plus Jakarta Sans are the #1 statistical defaults picked by AI coding tools.',
        es: 'Inter, Space Grotesk, Geist y Plus Jakarta Sans son las opciones nº 1 que eligen por defecto las herramientas de IA.',
      },
      comoArreglar: {
        en: 'Choose a headline typeface with real voice that matches the business, and self-host it.',
        es: 'Elige una tipografía de titulares con personalidad acorde al negocio y sírvela tú mismo.',
      },
    });
  }

  // 3. Una sola palabra en serif cursiva dentro de un H1 sans
  if (datos.h1?.palabraSerifCursiva) {
    senales.push({
      id: 'palabra-serif-cursiva',
      area: 'tipografia',
      peso: 9,
      gravedad: 'media',
      rect: datos.h1.rect,
      donde: datos.h1.selector,
      cita: datos.h1.text,
      titulo: {
        en: 'Single italic-serif accent word inside a sans headline',
        es: 'Una sola palabra en serif cursiva dentro de un H1 sans',
      },
      quePasa: {
        en: `The main headline mixes a sans-serif sentence with a lone italic serif highlight ("${datos.h1.text.slice(0, 70)}").`,
        es: `El titular principal mete una palabra suelta en serif cursiva dentro de una frase sans («${datos.h1.text.slice(0, 70)}»).`,
      },
      porQue: {
        en: 'When asked to look "editorial" or "luxury", LLMs almost always italicise one word in Instrument Serif / Playfair inside a sans H1.',
        es: 'Cuando le pides a una IA algo «editorial» o «premium», casi siempre mete una palabra suelta en serif cursiva dentro del H1.',
      },
      comoArreglar: {
        en: 'Build an authentic typographic system across the whole page instead of a one-word serif gimmick.',
        es: 'Construye un sistema tipográfico coherente en toda la web en lugar del truco de una palabra en cursiva.',
      },
    });
  }

  // 4. Emojis decorativos en titulares o botones
  const conEmoji = [
    ...datos.encabezados.map((h) => ({ t: h.text, s: h.selector, r: h.rect })),
    ...datos.botones.map((b) => ({ t: b.text, s: b.selector, r: b.rect })),
    ...(datos.pillSobreH1 ? [{ t: datos.pillSobreH1.text, s: datos.pillSobreH1.selector, r: datos.pillSobreH1.rect }] : []),
  ].filter((x) => EMOJI_DECORATIVO.test(x.t));
  if (conEmoji.length >= 2) {
    senales.push({
      id: 'emojis-decorativos',
      area: 'tipografia',
      peso: 10,
      gravedad: 'media',
      rect: conEmoji[0].r,
      donde: conEmoji[0].s,
      cita: conEmoji.slice(0, 3).map((x) => x.t).join(' · '),
      titulo: {
        en: 'Decorative AI emojis in headings or UI labels',
        es: 'Emojis decorativos de IA en titulares o botones',
      },
      quePasa: {
        en: `Found ${conEmoji.length} headings/buttons decorated with cliché emojis (✨, 🚀, ⚡…).`,
        es: `Aparecen ${conEmoji.length} titulares o botones decorados con emojis tópicos (✨, 🚀, ⚡…).`,
      },
      porQue: {
        en: 'LLMs sprinkle sparkles (✨) and rockets (🚀) into headings and buttons to simulate enthusiasm.',
        es: 'Los modelos salpican estrellitas (✨) y cohetes (🚀) en titulares y botones para fingir entusiasmo.',
      },
      comoArreglar: {
        en: 'Strip decorative emojis out of the UI chrome and let clear writing do the work.',
        es: 'Quita los emojis decorativos de la interfaz y deja que el texto claro haga su trabajo.',
      },
    });
  }

  // 5. Repetición de micro-eyebrows en mayúsculas sobre cada sección
  if (datos.eyebrowsMayus.length >= 3) {
    const e = datos.eyebrowsMayus[0];
    senales.push({
      id: 'eyebrows-repetidos',
      area: 'tipografia',
      peso: 8,
      gravedad: 'baja',
      rect: e.rect,
      donde: e.selector,
      cita: datos.eyebrowsMayus.slice(0, 4).map((x) => x.text).join(' · '),
      titulo: {
        en: 'Tiny uppercase eyebrow label above every section',
        es: 'Micro-etiqueta en mayúsculas encima de cada sección',
      },
      quePasa: {
        en: `Found ${datos.eyebrowsMayus.length} sections preceded by a tiny tracked-out uppercase label (${datos.eyebrowsMayus.slice(0, 3).map((x) => x.text).join(', ')}).`,
        es: `Hay ${datos.eyebrowsMayus.length} secciones precedidas por una etiquetita en mayúsculas espaciadas (${datos.eyebrowsMayus.slice(0, 3).map((x) => x.text).join(', ')}).`,
      },
      porQue: {
        en: 'Putting "FEATURES", "PRICING", "TESTIMONIALS" in 12px uppercase above every H2 is a classic AI section template.',
        es: 'Poner «CARACTERÍSTICAS», «PRECIOS», «TESTIMONIOS» en 12px mayúsculas sobre cada H2 es un molde mecánico de IA.',
      },
      comoArreglar: {
        en: 'Drop redundant section labels whenever the H2 already says what the section is about.',
        es: 'Elimina las etiquetas redundantes cuando el propio H2 ya explica de qué va la sección.',
      },
    });
  }

  return senales;
}
