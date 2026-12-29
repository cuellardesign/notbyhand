import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { evaluarDatos } from '../motor/analizar.mjs';
import { calcularPuntuacion, veredictoDe } from '../motor/puntuacion.mjs';
import { detectarPaleta } from '../motor/senales/paleta.mjs';
import { detectarTipografia } from '../motor/senales/tipografia.mjs';
import { detectarComposicion } from '../motor/senales/composicion.mjs';
import { detectarTexto } from '../motor/senales/texto.mjs';
import { detectarHumano } from '../motor/senales/humano.mjs';
import { crearServidor } from '../servidor.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function datosBase(extra = {}) {
  return {
    urlFinal: 'https://ejemplo.com/',
    hostname: 'ejemplo.com',
    title: 'Ejemplo',
    lang: 'es',
    palabras: 140,
    textoVisible: 'Taller de carpintería artesanal desde 1998. Hacemos mesas y puertas a medida para viviendas y locales.',
    rawHtml: '<html><body><h1>Carpintería</h1></body></html>',
    fondoEfectivo: 'rgb(255, 255, 255)',
    bodyColor: 'rgb(20, 20, 20)',
    bodyFont: 'Georgia, serif',
    h1: {
      text: 'Carpintería a medida',
      selector: 'h1',
      fontFamily: 'Georgia, serif',
      fontSize: 48,
      textAlign: 'left',
      palabraSerifCursiva: false,
      rect: { x: 40, y: 80, width: 600, height: 60 },
    },
    encabezados: [],
    botones: [],
    pillSobreH1: null,
    eyebrowsMayus: [],
    blurBlobs: [],
    glassCards: [],
    gradientesMorados: [],
    acentoTerracota: 0,
    etiquetasNumeradas: [],
    serifGrandeConCursiva: null,
    cajasIcono: [],
    puntosPulso: [],
    gridsSimetricos: [],
    mediaClasesPorElemento: 1.5,
    tailwindHits: 0,
    svgsTotal: 0,
    svgsIcono24: 0,
    svgsCustom: 0,
    imgsTotal: 1,
    stockImgs: [],
    realLocalImgsCount: 0,
    ratiosUnicos: 0,
    familiasFuentes: ['Georgia'],
    fuentesCargadas: [],
    googleFontsLinks: [],
    favicon: '/favicon.ico',
    generatorMeta: '',
    ogImage: '',
    alturaDocumento: 1200,
    ...extra,
  };
}

// 1. Página 403, 404, bloqueada o vacía -> «No se ha podido analizar», sin nota (global === null)
test('1. página con 403, 404, bloqueada o vacía devuelve sin nota y «No se ha podido analizar»', () => {
  const r404 = evaluarDatos(datosBase({ title: '404 Not Found', palabras: 6, textoVisible: '404 Not Found' }), [], { status: 404 });
  assert.equal(r404.puntuacion.global, null);
  assert.match(r404.puntuacion.veredicto.es, /no se ha podido analizar/i);

  const r403 = evaluarDatos(datosBase(), [], { status: 403 });
  assert.equal(r403.puntuacion.global, null);

  const bloqueada = evaluarDatos(
    datosBase({
      title: 'Just a moment...',
      palabras: 18,
      textoVisible: 'Just a moment... Enable JavaScript and cookies to continue. Checking your browser.',
    }),
    [],
    { status: 200 }
  );
  assert.equal(bloqueada.puntuacion.global, null);

  const vacia = evaluarDatos(datosBase({ palabras: 0, textoVisible: '', imgsTotal: 0 }), [], { status: 200 });
  assert.equal(vacia.puntuacion.global, null);
});

// 2. data-lov-id decide el veredicto y el oficio humano no lo rebaja
test('2. data-lov-id decide el veredicto IA y el oficio humano no lo rebaja', () => {
  const conLovableYOficio = evaluarDatos(
    datosBase({
      rawHtml: '<div data-lov-id="src/App.tsx:10:2">Hola</div>',
      realLocalImgsCount: 6,
      textoVisible: 'Carpintería en Calle Real 4, teléfono 956 123 456. Hacemos muebles de madera maciza a medida para casas y tiendas.',
    })
  );
  const sinOficio = evaluarDatos(
    datosBase({
      rawHtml: '<div data-lov-id="src/App.tsx:10:2">Hola</div>',
      realLocalImgsCount: 0,
    })
  );
  assert.equal(conLovableYOficio.puntuacion.veredicto.nivel, 'ia');
  assert.ok(conLovableYOficio.puntuacion.global >= 75, `Esperaba >= 75 y dio ${conLovableYOficio.puntuacion.global}`);
  assert.equal(conLovableYOficio.puntuacion.global, sinOficio.puntuacion.global, 'El oficio humano no debe rebajar un rastro directo');
});

// 3. __Inter_a1b2c3 (Next) se limpia con una sola función compartida
test('3. __Inter_a1b2c3 de Next.js se reconoce como Inter en tipografia.mjs y no cuenta como propia en humano.mjs', async () => {
  const datos = datosBase({
    familiasFuentes: ['__Inter_a1b2c3', '__Inter_Fallback_a1b2c3'],
    fuentesCargadas: ['__Inter_a1b2c3'],
  });
  const senalesTipo = detectarTipografia(datos);
  assert.equal(senalesTipo.some((s) => s.id === 'tipografia-default-ia'), true, 'Debe detectar __Inter_a1b2c3 como Inter default');

  const humanos = detectarHumano(datos);
  assert.equal(humanos.some((h) => h.id === 'oficio-tipografia'), false);

  // Comprobar que comparten una única función de limpieza exportada
  const modFuentes = await import('../motor/fuentes.mjs');
  assert.equal(typeof modFuentes.limpiarNombreFuente, 'function');
  assert.equal(modFuentes.limpiarNombreFuente('__Inter_a1b2c3'), 'inter');
  assert.equal(modFuentes.limpiarNombreFuente('__Plus_Jakarta_Sans_9f8e7d'), 'plus jakarta sans');
});

// 4. Oficio humano: quitar puntos por fondo claro, CSS limpio, política de privacidad y fuente poco común
test('4. oficio humano no da puntos por fondo claro, CSS limpio, política de privacidad ni fuente poco común', () => {
  const humanos = detectarHumano(
    datosBase({
      fondoEfectivo: 'rgb(250, 250, 250)',
      mediaClasesPorElemento: 1.2,
      tailwindHits: 0,
      fuentesCargadas: ['Bricolage Grotesque', 'Sohne'],
      textoVisible: 'Bienvenido a nuestra web. Consulta nuestra Política de privacidad y Aviso legal para más información sobre cookies.',
      realLocalImgsCount: 0,
    })
  );
  assert.equal(humanos.length, 0, `No debería dar puntos humanos y dio: ${JSON.stringify(humanos)}`);
});

// 5. Estilo editorial de IA actual: fondo crema + serif grande con palabra en cursiva + acento terracota + etiquetas «01 —»
test('5. detecta el estilo editorial cálido de IA solo cuando coinciden varios rasgos', () => {
  // Con 4 rasgos -> salta
  const editorialIA = detectarPaleta(
    datosBase({
      fondoEfectivo: 'rgb(250, 246, 238)', // crema cálido
      serifGrandeConCursiva: { text: 'Crafted with intention for modern teams', selector: 'h1', rect: null },
      acentoTerracota: 3,
      etiquetasNumeradas: ['01 — Strategy', '02 — Execution', '03 — Growth'],
    })
  );
  assert.equal(editorialIA.some((s) => s.id === 'estilo-editorial-ia'), true);

  // Con solo 1 rasgo (solo fondo crema, como una panadería real) -> NO salta
  const soloCrema = detectarPaleta(
    datosBase({
      fondoEfectivo: 'rgb(246, 243, 235)',
      serifGrandeConCursiva: null,
      acentoTerracota: 0,
      etiquetasNumeradas: [],
    })
  );
  assert.equal(soloCrema.some((s) => s.id === 'estilo-editorial-ia'), false);
});

// 6. Degradados en rgba y en oklch
test('6. detecta degradados IA escritos en rgba() y en oklch()', async () => {
  const { esGradienteIA } = await import('../motor/senales/paleta.mjs');
  assert.equal(
    esGradienteIA('linear-gradient(135deg, rgba(139, 92, 246, 0.45), rgba(6, 182, 212, 0.25))'),
    true,
    'Debe detectar rgba violeta/cian'
  );
  assert.equal(
    esGradienteIA('linear-gradient(to right, oklch(0.62 0.25 300), oklch(0.72 0.16 210))'),
    true,
    'Debe detectar oklch violeta/cian'
  );
  assert.equal(
    esGradienteIA('linear-gradient(180deg, rgba(255, 255, 255, 1), rgba(245, 245, 245, 1))'),
    false,
    'No debe marcar un degradado gris neutro'
  );
});

// 7. «99.9%», «50K+» y «no solo X — es Y» (símbolos junto a espacios)
test('7. detecta «99.9%», «50K+» y «no solo X — es Y» aunque acaben en símbolo', () => {
  const comp = detectarComposicion(
    datosBase({
      textoVisible: 'Resultados probados: 99.9% de disponibilidad garantizada, más de 50K+ equipos activos y soporte 24/7 en todo el mundo.',
    })
  );
  assert.equal(comp.some((s) => s.id === 'cifras-vanidad-ia'), true, 'Debe detectar 99.9%, 50K+ y 24/7');

  const txt = detectarTexto(
    datosBase({
      palabras: 50,
      textoVisible:
        'Nuestra plataforma cambia tu día a día porque no solo automatiza tareas — es el nuevo cerebro operativo de toda tu empresa moderna.',
    })
  );
  assert.equal(txt.some((s) => s.id === 'antitesis-no-solo'), true, 'Debe detectar «no solo X — es Y»');
});

// 8. «Calle Real 4» y «956 123 456» cuentan como datos reales
test('8. «Calle Real 4» y «956 123 456» cuentan como datos reales de negocio', () => {
  const porCalle = detectarHumano(datosBase({ textoVisible: 'Visítanos en Calle Real 4, abierto de lunes a sábado.' }));
  assert.equal(porCalle.some((h) => h.id === 'oficio-datos-reales'), true, 'Calle Real 4 debe contar');

  const porTel = detectarHumano(datosBase({ textoVisible: 'Reservas y encargos en el 956 123 456 en horario de mañana.' }));
  assert.equal(porTel.some((h) => h.id === 'oficio-datos-reales'), true, '956 123 456 debe contar');
});

// 9. navegador.mjs no lleva --no-sandbox
test('9. navegador.mjs no desactiva el sandbox de Chrome (--no-sandbox)', () => {
  const codigo = fs.readFileSync(path.join(RAIZ, 'motor', 'navegador.mjs'), 'utf8');
  assert.equal(codigo.includes('--no-sandbox'), false, 'No debe contener --no-sandbox');
});

// 10. GET /% no tira abajo el servidor
test('10. GET /% devuelve 400 sin apagar el servidor', async () => {
  const srv = crearServidor();
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();
  try {
    const statusMal = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/%`, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      }).on('error', reject);
    });
    assert.equal(statusMal, 400);

    // El servidor sigue vivo después de GET /%
    const statusOk = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/api/estado`, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      }).on('error', reject);
    });
    assert.equal(statusOk, 200);
  } finally {
    srv.close();
  }
});

// 11. Veredicto bajo dice «No se han visto señales de IA» en lugar de «Parece hecha a mano»
test('11. el veredicto sin señales dice «No se han visto señales de IA»', () => {
  const v = veredictoDe(0);
  assert.match(v.es, /^No se han visto señales de IA\.?$/);
  assert.equal(v.es.includes('Parece hecha a mano'), false);
});

// 12. Recursos corrientes solos (fuente default + iconos 24x24 + rejilla de tarjetas) <= 15 %, y suman normal con indicios propios de IA
test('12. fuente por defecto, iconos 24x24 y rejilla solos no pasan del 15 %, pero suman normal con indicios de IA', () => {
  const soloCorrientes = evaluarDatos(
    datosBase({
      familiasFuentes: ['Inter'],
      fuentesCargadas: ['Inter'],
      svgsIcono24: 10,
      gridsSimetricos: [{ count: 3, conSvg: 3, selector: 'div.grid', rect: null, sample: 'Servicio uno con texto normal de tarjeta' }],
    })
  );
  assert.ok(soloCorrientes.puntuacion.global <= 15, `Esperaba <= 15 % y dio ${soloCorrientes.puntuacion.global} %`);

  const conFrasesIA = evaluarDatos(
    datosBase({
      familiasFuentes: ['Inter'],
      fuentesCargadas: ['Inter'],
      svgsIcono24: 10,
      gridsSimetricos: [{ count: 3, conSvg: 3, selector: 'div.grid', rect: null, sample: 'Servicio uno con texto normal de tarjeta' }],
      textoVisible:
        'Elevate your business and unlock the full power of seamless next-generation workflows designed to supercharge your team every day.',
    })
  );
  const soloFrasesIA = evaluarDatos(
    datosBase({
      textoVisible:
        'Elevate your business and unlock the full power of seamless next-generation workflows designed to supercharge your team every day.',
    })
  );
  assert.ok(
    conFrasesIA.puntuacion.global > soloFrasesIA.puntuacion.global + 15,
    `Con indicio de IA deben sumar con normalidad (${conFrasesIA.puntuacion.global} % vs ${soloFrasesIA.puntuacion.global} %)`
  );
});

// 13. Empresa normal (Inter + 10 iconos + 3 tarjetas + dirección + teléfono) queda por debajo de web morada y de web estilo crema
test('13. empresa normal con Inter, 10 iconos, 3 tarjetas, dirección y teléfono queda por debajo de web morada y de estilo crema', () => {
  const empresaNormal = evaluarDatos(
    datosBase({
      familiasFuentes: ['Inter'],
      fuentesCargadas: ['Inter'],
      svgsIcono24: 10,
      gridsSimetricos: [{ count: 3, conSvg: 3, selector: 'div.grid', rect: null, sample: 'Instalaciones eléctricas y mantenimiento' }],
      textoVisible: 'Empresa de electricidad en Calle Real 4, atención en el 956 123 456 de lunes a viernes para hogares y comercios.',
    })
  );
  const webMorada = evaluarDatos(
    datosBase({
      fondoEfectivo: 'rgb(9, 9, 11)',
      gradientesMorados: [{ selector: 'div.hero', rect: null }],
    })
  );
  const webCrema = evaluarDatos(
    datosBase({
      fondoEfectivo: 'rgb(250, 246, 238)',
      serifGrandeConCursiva: { text: 'Crafted with intention', selector: 'h1', rect: null },
      acentoTerracota: 3,
      etiquetasNumeradas: ['01 — Strategy', '02 — Execution'],
    })
  );

  assert.ok(
    empresaNormal.puntuacion.global < webMorada.puntuacion.global,
    `Empresa normal (${empresaNormal.puntuacion.global} %) debe quedar por debajo de web morada (${webMorada.puntuacion.global} %)`
  );
  assert.ok(
    empresaNormal.puntuacion.global < webCrema.puntuacion.global,
    `Empresa normal (${empresaNormal.puntuacion.global} %) debe quedar por debajo de web crema (${webCrema.puntuacion.global} %)`
  );
});

// 14. Limpieza de duplicados en navegador.mjs y void en humano.mjs
test('14. rgbAHsl, parsearRgb y detector de degradados no están repetidos en navegador.mjs y humano.mjs no tiene void', () => {
  const codNav = fs.readFileSync(path.join(RAIZ, 'motor', 'navegador.mjs'), 'utf8');
  assert.equal(codNav.includes('rgbAHsl'), false, 'rgbAHsl no debe repetirse en navegador.mjs');
  assert.equal(/const\s+parsearRgb\b|function\s+parsearRgb\b/.test(codNav), false, 'parsearRgb no debe definirse en navegador.mjs');
  assert.equal(codNav.includes('esGradienteAI'), false, 'El detector de degradados no debe repetirse en navegador.mjs');

  const codHum = fs.readFileSync(path.join(RAIZ, 'motor', 'senales', 'humano.mjs'), 'utf8');
  assert.equal(codHum.includes('void limpiarNombreFuente'), false, 'Quitar void limpiarNombreFuente de humano.mjs');
});

// 15. Señales flojas (sin favicon, tabla de precios, eyebrows, etc.) junto a recursos corrientes no rompen el tope del 15 %
test('15. empresa normal con Inter, iconos, tres tarjetas, sin favicon y con tabla de precios no pasa del 15 %, y morada/crema/Lovable mantienen su nota', () => {
  const empresaSinFaviconYPrecios = evaluarDatos(
    datosBase({
      familiasFuentes: ['Inter'],
      fuentesCargadas: ['Inter'],
      svgsIcono24: 10,
      gridsSimetricos: [{ count: 3, conSvg: 3, selector: 'div.grid', rect: null, sample: 'Servicio uno con texto normal de tarjeta' }],
      favicon: '',
      textoVisible: 'Nuestros planes para empresas: Starter desde 10 €, Pro (Más popular) desde 29 € y Empresa a medida.',
    })
  );
  assert.ok(
    empresaSinFaviconYPrecios.puntuacion.global <= 15,
    `Esperaba <= 15 % y dio ${empresaSinFaviconYPrecios.puntuacion.global} %`
  );

  const webMorada = evaluarDatos(
    datosBase({
      fondoEfectivo: 'rgb(9, 9, 11)',
      gradientesMorados: [{ selector: 'div.hero', rect: null }],
    })
  );
  const webCrema = evaluarDatos(
    datosBase({
      fondoEfectivo: 'rgb(250, 246, 238)',
      serifGrandeConCursiva: { text: 'Crafted with intention', selector: 'h1', rect: null },
      acentoTerracota: 3,
      etiquetasNumeradas: ['01 — Strategy', '02 — Execution'],
    })
  );
  const webLovable = evaluarDatos(
    datosBase({
      rawHtml: '<div data-lov-id="App.tsx:1:1"></div>',
      realLocalImgsCount: 6,
      textoVisible: 'Tienda en Calle Real 4, tel 956 123 456. Muebles hechos en madera maciza para viviendas.',
    })
  );

  assert.equal(webMorada.puntuacion.global, 25);
  assert.equal(webCrema.puntuacion.global, 27);
  assert.equal(webLovable.puntuacion.global, 85);
});
