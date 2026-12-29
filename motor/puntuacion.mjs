// Motor de puntuación transparente (0–98, o null cuando no se ha podido analizar).

export const AREAS = [
  { id: 'paleta', en: 'Color & glow', es: 'Paleta y luz', techo: 32 },
  { id: 'tipografia', en: 'Typography', es: 'Tipografía', techo: 28 },
  { id: 'composicion', en: 'Layout', es: 'Composición', techo: 34 },
  { id: 'texto', en: 'Copy', es: 'Texto', techo: 32 },
  { id: 'medios', en: 'Media & icons', es: 'Medios e iconos', techo: 28 },
  { id: 'codigo', en: 'Code trace', es: 'Código y rastro', techo: 30 },
];

export function veredictoDe(puntuacion) {
  if (puntuacion === null || puntuacion === undefined || Number.isNaN(puntuacion)) {
    return {
      nivel: 'no-analizable',
      en: 'Could not be analyzed.',
      es: 'No se ha podido analizar.',
      subEn: 'The page returned an error, is blocked or has no analyzable content.',
      subEs: 'La página devolvió un error, está bloqueada o está vacía.',
    };
  }
  if (puntuacion <= 20) {
    return {
      nivel: 'humana',
      en: 'No AI signals seen.',
      es: 'No se han visto señales de IA.',
      subEn: 'No clear AI template patterns showed up in what was checked.',
      subEs: 'No aparecen patrones claros de plantilla de IA en lo analizado.',
    };
  }
  if (puntuacion <= 45) {
    return {
      nivel: 'casi-humana',
      en: 'Few AI signals, with some template touches.',
      es: 'Pocas señales, con algún toque de IA.',
      subEn: 'Most of the page avoids AI defaults, though a few elements borrow from them.',
      subEs: 'La mayor parte evita los moldes por defecto, aunque varios detalles tiran de recursos típicos de IA.',
    };
  }
  if (puntuacion <= 70) {
    return {
      nivel: 'mezcla',
      en: 'Mixed — smells like AI templates.',
      es: 'Mezcla — huele a plantilla de IA.',
      subEn: 'Several classic LLM design and copy tropes show up together.',
      subEs: 'Se juntan varios tics clásicos de diseño y texto generados por IA.',
    };
  }
  return {
    nivel: 'ia',
    en: 'Strong AI fingerprint.',
    es: 'Huella clara de IA.',
    subEn: 'Direct builder traces or stacked palette, layout, copy and code patterns point to AI generation.',
    subEs: 'Un rastro directo de generador o la suma de paleta, composición, texto y código apuntan a generación con IA.',
  };
}

export function puntuacionNoAnalizable(motivo = 'vacia') {
  return {
    noAnalizable: true,
    motivo,
    global: null,
    veredicto: veredictoDe(null),
    porArea: AREAS.map((area) => ({
      id: area.id,
      nombre: { en: area.en, es: area.es },
      nota: null,
      cantidad: 0,
      graves: 0,
    })),
    peorArea: null,
    totalActivas: 0,
    totalGraves: 0,
    creditoHumano: 0,
    descartadas: [],
  };
}

// Recursos habituales o señales débiles: sin un indicio propio de IA no pueden subir la nota por encima del 15 %
const SENALES_CORRIENTES = new Set([
  'tipografia-default-ia',
  'inundacion-iconos-lucide',
  'grid-tarjetas-clonicas',
  'favicon-plantilla',
  'precios-tres-planes',
  'eyebrows-repetidos',
  'sin-fotografia-real',
  'abuso-rayas-largas',
  'fotos-stock-unsplash',
  'punto-pulso-decorativo',
]);

export function calcularPuntuacion(senales, signosHumanos = [], descartadas = []) {
  const ignoradas = new Set(descartadas);
  const activas = senales.filter((s) => !ignoradas.has(s.id));

  const tieneHuellaDirecta = activas.some((s) => s.id === 'huella-generador-ia');
  const hayIndicioPropioIA = activas.some((s) => !SENALES_CORRIENTES.has(s.id));
  const sumaBruta = activas.reduce((acc, s) => acc + (s.peso || 0), 0);
  const sumaEfectiva = hayIndicioPropioIA ? sumaBruta : Math.min(10, sumaBruta);
  const creditoHumano = Math.min(18, signosHumanos.reduce((acc, h) => acc + (h.credito || 0), 0));

  // Un rastro directo de generador decide el veredicto y el oficio humano no lo rebaja
  const descuento = tieneHuellaDirecta ? 0 : creditoHumano;
  const neto = Math.max(0, sumaEfectiva - descuento);
  const curva = neto === 0 ? 0 : Math.min(98, Math.round(98 * (1 - Math.exp(-neto / 62))));
  const topeada = hayIndicioPropioIA ? curva : Math.min(15, curva);
  const global = tieneHuellaDirecta ? Math.max(85, topeada) : topeada;

  const porArea = AREAS.map((area) => {
    const deArea = activas.filter((s) => s.area === area.id);
    const pts = deArea.reduce((acc, s) => acc + (s.peso || 0), 0);
    let nota = pts === 0 ? 0 : Math.min(98, Math.round((pts / area.techo) * 90));
    if (tieneHuellaDirecta && area.id === 'codigo') nota = Math.max(85, nota);
    const graves = deArea.filter((s) => s.gravedad === 'alta').length;
    return {
      id: area.id,
      nombre: { en: area.en, es: area.es },
      nota,
      cantidad: deArea.length,
      graves,
    };
  });

  const peorArea = [...porArea].sort((a, b) => b.nota - a.nota)[0];

  return {
    noAnalizable: false,
    global,
    veredicto: veredictoDe(global),
    porArea,
    peorArea: peorArea && peorArea.nota > 0 ? peorArea.id : null,
    totalActivas: activas.length,
    totalGraves: activas.filter((s) => s.gravedad === 'alta').length,
    creditoHumano: descuento,
    descartadas: Array.from(ignoradas),
  };
}
