// Área 1: Paleta, luz y estética de IA (degradados morado/índigo en hex/rgb/rgba/hsl/oklch, brillos blur, glassmorphism, estilo editorial IA)

function rgbAHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export function parsearRgb(str) {
  const m = String(str || '').match(/rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if (!m) return null;
  let a = 1;
  if (m[4] !== undefined) {
    a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  }
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a };
}

export function luminanciaFondo(rgbStr) {
  const c = parsearRgb(rgbStr);
  if (!c || c.a < 0.25) return 1;
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
}

export function esFondoOscuro(rgbStr) {
  return luminanciaFondo(rgbStr) < 0.22;
}

export function esFondoCrema(rgbStr) {
  const c = parsearRgb(rgbStr);
  if (!c || c.a < 0.5) return false;
  return c.r >= 235 && c.r <= 254 && c.g >= 224 && c.b >= 198 && c.r - c.b >= 7 && c.g - c.b >= 3;
}

export function esColorTerracota(rgbStr) {
  const c = parsearRgb(rgbStr);
  if (!c || c.a < 0.35) return false;
  const { h, s, l } = rgbAHsl(c.r, c.g, c.b);
  return h >= 8 && h <= 32 && s >= 0.36 && s <= 0.88 && l >= 0.32 && l <= 0.68;
}

function esHslMoradoOCian(h, s, l) {
  if (s < 0.35 || l < 0.14 || l > 0.88) return false;
  const esVioletaIndigo = h >= 242 && h <= 338;
  const esCianElectrico = h >= 175 && h <= 206 && s >= 0.45;
  return esVioletaIndigo || esCianElectrico;
}

export function esGradienteIA(cssStr) {
  const s = String(cssStr || '');
  if (!/gradient\(/i.test(s)) return false;

  // 1. Palabras clave directas
  if (/\b(purple|violet|indigo|fuchsia|magenta|cyan)\b/i.test(s)) return true;

  // 2. Hex (#rgb, #rrggbb, #rrggbbaa)
  const hexes = s.match(/#([0-9a-f]{3,8})\b/gi) || [];
  for (const raw of hexes) {
    const h = raw.slice(1);
    let r = 0, g = 0, b = 0;
    if (h.length === 3 || h.length === 4) {
      r = parseInt(h[0] + h[0], 16);
      g = parseInt(h[1] + h[1], 16);
      b = parseInt(h[2] + h[2], 16);
    } else if (h.length >= 6) {
      r = parseInt(h.slice(0, 2), 16);
      g = parseInt(h.slice(2, 4), 16);
      b = parseInt(h.slice(4, 6), 16);
    }
    const hsl = rgbAHsl(r, g, b);
    if (esHslMoradoOCian(hsl.h, hsl.s, hsl.l)) return true;
  }

  // 3. rgb() y rgba() (con comas o con espacios/barra)
  const rgbs = s.match(/rgba?\([^)]+\)/gi) || [];
  for (const item of rgbs) {
    const c = parsearRgb(item);
    if (!c || c.a < 0.12) continue;
    const hsl = rgbAHsl(c.r, c.g, c.b);
    if (esHslMoradoOCian(hsl.h, hsl.s, hsl.l)) return true;
  }

  // 4. hsl() y hsla()
  const hsls = s.match(/hsla?\(\s*([\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%/gi) || [];
  for (const item of hsls) {
    const m = item.match(/([\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%/i);
    if (m && esHslMoradoOCian(parseFloat(m[1]) % 360, parseFloat(m[2]) / 100, parseFloat(m[3]) / 100)) return true;
  }

  // 5. oklch(L C H [/ A])
  const oklchs = s.match(/oklch\([^)]+\)/gi) || [];
  for (const item of oklchs) {
    const m = item.match(/oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(deg|rad|turn)?(?:\s*\/\s*([\d.]+%?))?\s*\)/i);
    if (!m) continue;
    const L = m[1].endsWith('%') ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
    const C = parseFloat(m[2]);
    let H = parseFloat(m[3]);
    const unit = (m[4] || 'deg').toLowerCase();
    if (unit === 'turn') H *= 360;
    else if (unit === 'rad') H = (H * 180) / Math.PI;
    H = ((H % 360) + 360) % 360;
    const alpha = m[5] ? (m[5].endsWith('%') ? parseFloat(m[5]) / 100 : parseFloat(m[5])) : 1;
    if (alpha < 0.12 || C < 0.08 || L < 0.18 || L > 0.92) continue;
    if ((H >= 260 && H <= 350) || (H >= 195 && H <= 235)) return true;
  }

  return false;
}

export function detectarPaleta(datos) {
  const senales = [];
  const oscuro = esFondoOscuro(datos.fondoEfectivo);

  if (oscuro && datos.gradientesMorados.length >= 1) {
    const primero = datos.gradientesMorados[0];
    senales.push({
      id: 'paleta-oscura-morada',
      area: 'paleta',
      peso: 18,
      gravedad: 'alta',
      rect: primero.rect || datos.h1?.rect || null,
      donde: primero.selector || 'body',
      titulo: {
        en: 'Dark canvas with purple/indigo AI gradients',
        es: 'Fondo oscuro con degradados morado/índigo de manual IA',
      },
      quePasa: {
        en: `Dark background paired with ${datos.gradientesMorados.length} violet, indigo or cyan gradient accents.`,
        es: `Fondo oscuro combinado con ${datos.gradientesMorados.length} degradados en tonos violeta, índigo o cian.`,
      },
      porQue: {
        en: 'Almost every LLM defaults to dark slate (#09090b / #0f172a) plus electric violet/cyan gradients when asked for a "modern" site.',
        es: 'Casi todos los modelos eligen por defecto fondo pizarra oscuro (#09090b / #0f172a) con degradados violeta/cian cuando les pides una web «moderna».',
      },
      comoArreglar: {
        en: 'Commit to a real brand palette and strip out decorative violet gradients.',
        es: 'Elige una paleta con intención real y elimina los degradados violeta decorativos.',
      },
    });
  }

  // Estilo editorial cálido actual de IA: solo si coinciden varios rasgos (>= 3 de 4)
  const rasgosEs = [];
  const rasgosEn = [];
  if (esFondoCrema(datos.fondoEfectivo)) {
    rasgosEs.push('fondo crema');
    rasgosEn.push('warm cream canvas');
  }
  if (datos.serifGrandeConCursiva || datos.h1?.palabraSerifCursiva) {
    rasgosEs.push('serif grande con palabra en cursiva');
    rasgosEn.push('large serif headline with italic accent');
  }
  if ((datos.acentoTerracota || 0) >= 1) {
    rasgosEs.push('acento terracota');
    rasgosEn.push('terracotta accent');
  }
  if ((datos.etiquetasNumeradas?.length || 0) >= 2) {
    rasgosEs.push('etiquetas «01 —»');
    rasgosEn.push('"01 —" numbered labels');
  }
  if (rasgosEs.length >= 3) {
    senales.push({
      id: 'estilo-editorial-ia',
      area: 'paleta',
      peso: rasgosEs.length === 4 ? 20 : 15,
      gravedad: 'alta',
      rect: datos.serifGrandeConCursiva?.rect || datos.h1?.rect || null,
      donde: datos.serifGrandeConCursiva?.selector || datos.h1?.selector || 'body',
      cita: datos.etiquetasNumeradas?.slice(0, 2).join(' · ') || datos.serifGrandeConCursiva?.text || '',
      titulo: {
        en: 'Warm "editorial luxury" AI template combo',
        es: 'Combinación «editorial cálida» de plantilla IA actual',
      },
      quePasa: {
        en: `Coincides on ${rasgosEn.length} signature traits: ${rasgosEn.join(', ')}.`,
        es: `Coinciden ${rasgosEs.length} rasgos de la receta actual de IA: ${rasgosEs.join(', ')}.`,
      },
      porQue: {
        en: 'When told to avoid dark purple SaaS clichés, modern LLMs converge on a second uniform recipe: cream background, giant serif with an italic word, terracotta buttons and "01 —" section counters.',
        es: 'Cuando se le pide huir del morado oscuro, la IA actual converge en su segunda plantilla fija: fondo crema, serif enorme con una palabra en cursiva, color terracota y numeración «01 —».',
      },
      comoArreglar: {
        en: 'Break the preset recipe: ground the palette and typography in actual brand materials and real photography instead of stock editorial tropes.',
        es: 'Rompe esa receta prefabricada: apoya el color y la letra en material real de la marca y quita los contadores «01 —» y la cursiva impostada.',
      },
    });
  }

  const hGradient = datos.encabezados.filter((h) => h.isGradientText);
  if (hGradient.length >= 1) {
    senales.push({
      id: 'titulo-gradiente',
      area: 'paleta',
      peso: 12,
      gravedad: 'media',
      rect: hGradient[0].rect,
      donde: hGradient[0].selector,
      cita: hGradient[0].text,
      titulo: {
        en: 'Gradient-clipped headline text',
        es: 'Titular pintado con degradado en el texto',
      },
      quePasa: {
        en: `Found ${hGradient.length} heading(s) using background-clip: text ("${hGradient[0].text.slice(0, 60)}").`,
        es: `Hay ${hGradient.length} titular(es) con degradado sobre las letras («${hGradient[0].text.slice(0, 60)}»).`,
      },
      porQue: {
        en: 'Gradient text on the hero H1 is one of the fastest giveaways of v0, Lovable and Bolt templates.',
        es: 'Pintar el H1 con degradado es uno de los tics más instantáneos de las plantillas de v0, Lovable y Bolt.',
      },
      comoArreglar: {
        en: 'Set the heading in solid high-contrast ink and build emphasis with size, weight and whitespace.',
        es: 'Pon el titular en tinta sólida de alto contraste y marca la jerarquía con tamaño, peso y espacio en blanco.',
      },
    });
  }

  if (datos.blurBlobs.length >= 1) {
    const b = datos.blurBlobs[0];
    senales.push({
      id: 'brillos-blur',
      area: 'paleta',
      peso: 11,
      gravedad: 'media',
      rect: b.rect,
      donde: b.selector,
      titulo: {
        en: 'Blurred glow blobs behind the layout',
        es: 'Manchas de luz difuminadas (glow blobs) en el fondo',
      },
      quePasa: {
        en: `Detected ${datos.blurBlobs.length} large blurred decorative layer(s) (blur ≥ 32px) sitting behind the content.`,
        es: `Se detectaron ${datos.blurBlobs.length} capa(s) decorativas con blur ≥ 32px detrás del contenido.`,
      },
      porQue: {
        en: 'AI tools drop blurred purple/blue circles behind heroes to fake visual depth when there is no real photography or art direction.',
        es: 'Las herramientas de IA sueltan círculos difuminados detrás del hero para fingir profundidad cuando no hay fotografía ni dirección de arte.',
      },
      comoArreglar: {
        en: 'Remove synthetic blur divs and use real photography, crisp rules or deliberate negative space.',
        es: 'Elimina esos divs con blur sintético y apoya la página en fotografía real, retícula limpia o espacio en blanco.',
      },
    });
  }

  if (datos.glassCards.length >= 3) {
    const g = datos.glassCards[0];
    senales.push({
      id: 'glassmorphism-exceso',
      area: 'paleta',
      peso: 9,
      gravedad: 'media',
      rect: g.rect,
      donde: g.selector,
      titulo: {
        en: 'Repeated frosted-glass cards',
        es: 'Abuso de tarjetas efecto cristal (glassmorphism)',
      },
      quePasa: {
        en: `${datos.glassCards.length} containers use backdrop-filter blur.`,
        es: `${datos.glassCards.length} contenedores usan backdrop-filter blur.`,
      },
      porQue: {
        en: 'Stacking semi-transparent blurred cards with 1px white/10 borders is a signature prompt-generated SaaS reflex.',
        es: 'Apilar tarjetas semitransparentes difuminadas con borde blanco al 10% es un reflejo automático de las webs hechas por prompt.',
      },
      comoArreglar: {
        en: 'Use clean opaque surfaces with deliberate contrast and keep translucency only for floating overlays.',
        es: 'Usa superficies sólidas con buen contraste y deja la translucidez solo para capas flotantes puntuales.',
      },
    });
  }

  return senales;
}
