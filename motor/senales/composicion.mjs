// Área 3: Composición y anatomía de plantilla (hero clónico, 3 tarjetas iguales, precios 3 niveles, cifras humo, CTA final)

const CTA_GENERICO = /\b(get started|start free|start for free|try for free|learn more|watch demo|book a demo|request a demo|empezar gratis|comenzar ahora|saber m[aá]s|ver demo|solicitar demo)\b/i;

// Sin \b detrás de % o + porque en JS % y + son \W y fallan antes de espacio
const RX_CIFRAS_VANIDAD = /(?<![\w.])(99\.9\s*%|100\s*%|10x|100x|[15]0(?:[.,]000|k)\s*\+|24\/7)(?=$|[\s.,;:!?)»"'\]])/gi;

export function detectarComposicion(datos) {
  const senales = [];

  const botonesHero = datos.botones.filter((b) => b.inHero);
  const ctasGenericosHero = botonesHero.filter((b) => CTA_GENERICO.test(b.text));
  const heroCentrado = datos.h1 && datos.h1.textAlign === 'center';
  if (heroCentrado && ctasGenericosHero.length >= 2) {
    senales.push({
      id: 'hero-plantilla-ia',
      area: 'composicion',
      peso: 14,
      gravedad: 'alta',
      rect: datos.h1.rect,
      donde: datos.h1.selector,
      cita: ctasGenericosHero.slice(0, 2).map((b) => b.text).join(' + '),
      titulo: {
        en: 'Centered AI hero with twin generic buttons',
        es: 'Hero centrado de plantilla IA con doble botón genérico',
      },
      quePasa: {
        en: `Centered H1 followed by the classic two-button pair: "${ctasGenericosHero.slice(0, 2).map((b) => b.text).join('" and "')}".`,
        es: `H1 centrado seguido de la pareja clásica de botones genéricos: «${ctasGenericosHero.slice(0, 2).map((b) => b.text).join('» y «')}».`,
      },
      porQue: {
        en: 'Centered headline + muted subtitle + "Get Started" & "Learn More" is the exact wireframe almost every AI outputs first.',
        es: 'Titular centrado + subtítulo gris + «Empezar gratis» y «Saber más» es el wireframe exacto que genera casi cualquier IA al primer intento.',
      },
      comoArreglar: {
        en: 'Pick one concrete primary action with real product copy and break the rigid centered-stack layout.',
        es: 'Quédate con una sola acción concreta con texto real de tu negocio y rompe la columna centrada de plantilla.',
      },
    });
  }

  if (datos.gridsSimetricos.length >= 1) {
    const g = datos.gridsSimetricos[0];
    senales.push({
      id: 'grid-tarjetas-clonicas',
      area: 'composicion',
      peso: 14,
      gravedad: 'alta',
      rect: g.rect,
      donde: g.selector,
      cita: g.sample,
      titulo: {
        en: 'Symmetric cloned feature-card grid',
        es: 'Rejilla simétrica de tarjetas clónicas con icono',
      },
      quePasa: {
        en: `Found ${datos.gridsSimetricos.length} symmetric grid(s) of ${g.count} equal-width cards with an icon and nearly identical text length.`,
        es: `Hay ${datos.gridsSimetricos.length} rejilla(s) de ${g.count} tarjetas del mismo ancho, todas con icono y textos de longitud casi idéntica.`,
      },
      porQue: {
        en: 'AI pads pages with 3 or 6 identical "icon + 3-word title + 2-line blurb" boxes because symmetry is the easiest thing to generate.',
        es: 'La IA rellena páginas con 3 o 6 cajas idénticas («icono + título de 3 palabras + 2 líneas») porque la simetría es lo más fácil de generar.',
      },
      comoArreglar: {
        en: 'Replace filler cards with real screenshots, photos or concrete proof, and vary visual weight by importance.',
        es: 'Sustituye las tarjetas de relleno por capturas reales, fotos o pruebas concretas, dando distinto peso a lo importante.',
      },
    });
  }

  const tienePreciosIA =
    /\b(most popular|m[aá]s popular|best value|recomendado)\b/i.test(datos.textoVisible) &&
    /\b(starter|free|b[aá]sico)\b/i.test(datos.textoVisible) &&
    /\b(pro|enterprise|empresa)\b/i.test(datos.textoVisible);
  if (tienePreciosIA) {
    senales.push({
      id: 'precios-tres-planes',
      area: 'composicion',
      peso: 9,
      gravedad: 'baja',
      donde: 'section (pricing)',
      titulo: {
        en: 'Boilerplate 3-tier Starter / Pro / Enterprise pricing',
        es: 'Tabla de precios genérica Starter / Pro / Enterprise',
      },
      quePasa: {
        en: 'Detected the standard Starter + Pro ("Most Popular") + Enterprise pricing table.',
        es: 'Se detectó la tabla estándar de tres planes: Starter + Pro («Más popular») + Enterprise.',
      },
      porQue: {
        en: 'When prompted for a SaaS landing page, AI reflexively invents three pricing tiers with a highlighted middle card.',
        es: 'Al pedir una landing de producto, la IA inventa por reflejo tres columnas de precios destacando la del medio.',
      },
      comoArreglar: {
        en: 'Present pricing around how your real customers buy instead of keeping the default 3-column SaaS mockup.',
        es: 'Muestra los precios como realmente contratan tus clientes en lugar de dejar la tabla SaaS de plantilla.',
      },
    });
  }

  const cifrasHumo = (datos.textoVisible || '').match(RX_CIFRAS_VANIDAD) || [];
  const unicasCifras = Array.from(new Set(cifrasHumo.map((c) => c.replace(/\s+/g, '').toLowerCase())));
  if (unicasCifras.length >= 3) {
    senales.push({
      id: 'cifras-vanidad-ia',
      area: 'composicion',
      peso: 9,
      gravedad: 'media',
      donde: 'stats strip',
      cita: unicasCifras.slice(0, 4).join(' · '),
      titulo: {
        en: 'Generic round vanity-metrics strip',
        es: 'Tira de cifras redondas de relleno (99.9%, 10x, 50k+)',
      },
      quePasa: {
        en: `Found ${unicasCifras.length} textbook AI vanity numbers together: ${unicasCifras.slice(0, 4).join(', ')}.`,
        es: `Aparecen ${unicasCifras.length} cifras redondas de manual juntas: ${unicasCifras.slice(0, 4).join(', ')}.`,
      },
      porQue: {
        en: 'Generated landings almost always drop a 3- or 4-column stat bar ("99.9% uptime · 10x faster · 50k+ users · 24/7 support") with made-up round figures.',
        es: 'Las landings generadas casi siempre meten una barra de 3 o 4 cifras redondas inventadas («99.9% · 10x más rápido · 50k+ usuarios · 24/7»).',
      },
      comoArreglar: {
        en: 'Use real, verifiable numbers from your business (e.g. "143 sites measured", "since 2019") or remove the stat strip.',
        es: 'Pon cifras reales y verificables de tu trabajo (ej. «143 webs medidas», «desde 2019») o quita esa barra.',
      },
    });
  }

  const ctaFinal = datos.encabezados.find((h) =>
    /\b(ready to (transform|elevate|get started|supercharge|scale|level up)|¿?listo para (transformar|empezar|llevar|impulsar))\b/i.test(h.text)
  );
  if (ctaFinal) {
    senales.push({
      id: 'banner-cta-final-ia',
      area: 'composicion',
      peso: 9,
      gravedad: 'media',
      rect: ctaFinal.rect,
      donde: ctaFinal.selector,
      cita: ctaFinal.text,
      titulo: {
        en: 'Template "Ready to transform…" closing CTA banner',
        es: 'Banner de cierre tipo «¿Listo para transformar…?»',
      },
      quePasa: {
        en: `Closing heading uses the classic AI wrap-up: "${ctaFinal.text}".`,
        es: `El bloque final usa el cierre típico de plantilla IA: «${ctaFinal.text}».`,
      },
      porQue: {
        en: 'AI-generated pages almost always end with a rounded gradient box asking "Ready to get started / transform your workflow?".',
        es: 'Las webs hechas con IA casi siempre rematan con una caja redondeada preguntando «¿Listo para transformar tu negocio?».',
      },
      comoArreglar: {
        en: 'End with a direct human next step: your email, phone, real booking link or honest download.',
        es: 'Cierra con un paso siguiente directo y humano: tu correo, teléfono, contacto real o descarga.',
      },
    });
  }

  return senales;
}
