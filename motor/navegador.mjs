import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { esColorTerracota, esGradienteIA, parsearRgb } from './senales/paleta.mjs';

const CANDIDATOS_NAVEGADOR = {
  win32: [
    `${process.env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['ProgramFiles(x86)']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env.LocalAppData}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env.ProgramFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${process.env.ProgramFiles}\\BraveSoftware\\Brave-Browser\\Application\\brave.exe`,
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ],
};

export function buscarNavegador() {
  if (process.env.NOTBYHAND_BROWSER && fs.existsSync(process.env.NOTBYHAND_BROWSER)) {
    return process.env.NOTBYHAND_BROWSER;
  }
  const lista = CANDIDATOS_NAVEGADOR[process.platform] || CANDIDATOS_NAVEGADOR.linux;
  return lista.find((ruta) => ruta && fs.existsSync(ruta)) || null;
}

export function normalizarUrl(entrada, { permitirLocal = true } = {}) {
  const limpia = String(entrada || '').trim();
  if (!limpia) throw new Error('URL vacía / Empty URL');
  const conProtocolo = /^https?:\/\//i.test(limpia) ? limpia : `https://${limpia}`;
  const parsed = new URL(conProtocolo);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Solo se admiten URLs http(s) / Only http(s) URLs are supported');
  }
  if (!permitirLocal) {
    const h = parsed.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '0.0.0.0' ||
      h === '[::1]' ||
      /^127\./.test(h) ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^169\.254\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      throw new Error('Por seguridad no se analizan direcciones IP privadas desde este formulario.');
    }
  }
  return parsed.href;
}

const CSS_OCULTAR_COOKIES = `
  #onetrust-consent-sdk, #CybotCookiebotDialog, #cookiebanner, #cookie-banner, #cookie-consent,
  [id*="cookie-consent" i], [id*="cookiebanner" i], [class*="cookie-banner" i], [class*="cookie-consent" i],
  [aria-label*="cookie" i][role="dialog"], [aria-label*="cookies" i][role="dialog"] {
    display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;
  }
`;

const ALTO_MAXIMO = 14000; // por encima, el JPEG deja de caber

export async function capturarPagina(url, { timeoutMs = 25000, onPaso = () => {} } = {}) {
  const executablePath = buscarNavegador();
  if (!executablePath) {
    throw new Error(
      'No se encontró Chrome o Edge instalado. Define NOTBYHAND_BROWSER si está en otra ruta. / Chrome or Edge not found. Set NOTBYHAND_BROWSER if installed elsewhere.'
    );
  }

  onPaso('abriendo');
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-dev-shm-usage'],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {
      /* Algunas webs mantienen conexiones abiertas; seguimos con lo ya cargado */
    });
    await page.addStyleTag({ content: CSS_OCULTAR_COOKIES }).catch(() => {});
    await page.waitForTimeout(300);

    onPaso('capturando');
    const capturaHero = (await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64');

    onPaso('leyendo', capturaHero);
    const crudos = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const selectorCorto = (el) => {
        if (!el || !el.tagName) return '';
        const tag = el.tagName.toLowerCase();
        if (el.id) return `${tag}#${el.id}`;
        const cls = typeof el.className === 'string'
          ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.')
          : '';
        return cls ? `${tag}.${cls}` : tag;
      };

      const rectDe = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return null;
        return {
          x: Math.max(0, Math.round(r.left + window.scrollX)),
          y: Math.max(0, Math.round(r.top + window.scrollY)),
          width: Math.round(Math.min(r.width, vw)),
          height: Math.round(Math.min(r.height, 900)),
        };
      };

      const fondosCandidatos = [
        document.body,
        document.documentElement,
        document.querySelector('#__next, #root, #app, main, body > div'),
      ]
        .filter(Boolean)
        .map((nodo) => getComputedStyle(nodo).backgroundColor);

      const bodyStyle = getComputedStyle(document.body);
      const rawHtml = document.documentElement.outerHTML.slice(0, 140000);
      const title = (document.title || '').trim();
      const lang = (document.documentElement.lang || '').trim().toLowerCase();
      const textoVisible = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
      const palabras = textoVisible ? textoVisible.split(/\s+/).length : 0;

      const RX_SERIF = /serif|playfair|cormorant|instrument|fraunces|garamond|lora|newsreader|baskerville|georgia|times/i;
      const h1 = document.querySelector('h1');
      const h1Style = h1 ? getComputedStyle(h1) : null;
      let h1PalabraSerifCursiva = false;
      if (h1) {
        for (const child of h1.querySelectorAll('em, i, span')) {
          const cst = getComputedStyle(child);
          const txt = (child.innerText || '').trim();
          if (txt && txt.split(/\s+/).length <= 3 && cst.fontStyle === 'italic' && RX_SERIF.test(cst.fontFamily) && !RX_SERIF.test(h1Style.fontFamily)) {
            h1PalabraSerifCursiva = true;
            break;
          }
        }
      }

      // Serif grande (H1/H2 >= 32px) con palabra(s) en cursiva (típico del estilo editorial cálido de IA)
      let serifGrandeConCursiva = null;
      for (const hEl of document.querySelectorAll('h1, h2')) {
        const st = getComputedStyle(hEl);
        if ((parseFloat(st.fontSize) || 0) < 32) continue;
        for (const child of hEl.querySelectorAll('em, i, span')) {
          const cst = getComputedStyle(child);
          const txt = (child.innerText || '').trim();
          if (txt && txt.split(/\s+/).length <= 5 && cst.fontStyle === 'italic' && (RX_SERIF.test(st.fontFamily) || RX_SERIF.test(cst.fontFamily))) {
            serifGrandeConCursiva = {
              text: (hEl.innerText || '').trim().slice(0, 120),
              selector: selectorCorto(hEl),
              rect: rectDe(hEl),
            };
            break;
          }
        }
        if (serifGrandeConCursiva) break;
      }

      const encabezados = Array.from(document.querySelectorAll('h1, h2, h3'))
        .slice(0, 45)
        .map((el) => {
          const st = getComputedStyle(el);
          const bgClip = st.webkitBackgroundClip || st.backgroundClip || '';
          const textFill = st.webkitTextFillColor || '';
          const hasGradientChild = Array.from(el.querySelectorAll('span')).some((sp) => {
            const s = getComputedStyle(sp);
            const c = s.webkitBackgroundClip || s.backgroundClip || '';
            return c.includes('text') && s.backgroundImage.includes('gradient');
          });
          return {
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || '').trim().slice(0, 160),
            selector: selectorCorto(el),
            fontFamily: st.fontFamily,
            fontSize: parseFloat(st.fontSize) || 0,
            color: st.color,
            isGradientText:
              hasGradientChild ||
              (bgClip.includes('text') &&
                (st.backgroundImage.includes('gradient') || textFill === 'rgba(0, 0, 0, 0)' || textFill === 'transparent')),
            rect: rectDe(el),
          };
        });

      const botones = Array.from(document.querySelectorAll('a, button'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 40 && r.height > 22 && r.top < vh * 1.4;
        })
        .slice(0, 35)
        .map((el) => ({
          text: (el.innerText || '').trim().slice(0, 80),
          selector: selectorCorto(el),
          inHero: el.getBoundingClientRect().top < vh,
          rect: rectDe(el),
        }));

      let pillSobreH1 = null;
      if (h1) {
        const h1Rect = h1.getBoundingClientRect();
        const candidatos = Array.from(document.querySelectorAll('span, div, a, p'))
          .filter((el) => {
            if (el.contains(h1) || h1.contains(el) || el.closest('nav, header')) return false;
            const r = el.getBoundingClientRect();
            const txt = (el.innerText || '').trim();
            if (!txt || txt.length > 65 || r.height > 44 || r.width > 440 || r.height < 14) return false;
            if (r.bottom > h1Rect.top + 8 || r.bottom < h1Rect.top - 130) return false;
            const st = getComputedStyle(el);
            const br = parseFloat(st.borderRadius) || 0;
            const hasBgOrBorder =
              (st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)') ||
              (parseFloat(st.borderTopWidth) || 0) > 0;
            return br >= 12 && hasBgOrBorder;
          });
        if (candidatos.length > 0) {
          pillSobreH1 = {
            text: (candidatos[0].innerText || '').trim().slice(0, 80),
            selector: selectorCorto(candidatos[0]),
            rect: rectDe(candidatos[0]),
          };
        }
      }

      const eyebrowsMayus = [];
      for (const h2 of document.querySelectorAll('h2')) {
        const prev = h2.previousElementSibling;
        if (!prev) continue;
        const txt = (prev.innerText || '').trim();
        const st = getComputedStyle(prev);
        if (
          txt &&
          txt.length <= 40 &&
          (st.textTransform === 'uppercase' || txt === txt.toUpperCase()) &&
          parseFloat(st.fontSize) <= 14 &&
          parseFloat(st.letterSpacing) >= 1
        ) {
          eyebrowsMayus.push({ text: txt, selector: selectorCorto(prev), rect: rectDe(prev) });
        }
      }

      const elementos = Array.from(document.querySelectorAll('body *')).slice(0, 1000);
      const blurBlobs = [];
      const glassCards = [];
      const gradientesRaw = [];
      const muestrasColor = [];
      const cajasIcono = [];
      const puntosPulso = [];
      const etiquetasNumeradas = [];
      let totalClases = 0;
      let elementosConClases = 0;
      let tailwindHits = 0;
      const familiasFuentes = new Set();

      for (const el of elementos) {
        const cls = typeof el.className === 'string' ? el.className.trim() : '';
        if (cls) {
          const partes = cls.split(/\s+/);
          totalClases += partes.length;
          elementosConClases++;
          if (/(bg-gradient-to-|backdrop-blur|from-purple|from-indigo|from-violet|border-white\/|text-transparent|bg-clip-text)/.test(cls)) {
            tailwindHits++;
          }
          if (/\b(animate-pulse|animate-ping|animate-bounce)\b/.test(cls)) {
            const r = rectDe(el);
            if (r && r.width <= 32 && r.height <= 32) {
              puntosPulso.push({ selector: selectorCorto(el), rect: r });
            }
          }
        }

        const st = getComputedStyle(el);
        if (st.fontFamily) familiasFuentes.add(st.fontFamily.split(',')[0].replace(/['"]/g, '').trim());

        if (muestrasColor.length < 400) {
          muestrasColor.push([st.backgroundColor, st.color, st.borderTopColor]);
        }

        if (el.children.length === 0) {
          const txt = (el.textContent || '').trim();
          if (txt.length >= 4 && txt.length <= 55 && /^0[1-9]\s*(?:—|–)\s*\S*/.test(txt)) {
            etiquetasNumeradas.push(txt);
          }
        }

        const filter = st.filter || '';
        const blurMatch = filter.match(/blur\((\d+(?:\.\d+)?)px\)/);
        if (blurMatch && parseFloat(blurMatch[1]) >= 32) {
          const r = rectDe(el);
          if (r && r.width >= 80 && r.height >= 80) blurBlobs.push({ selector: selectorCorto(el), rect: r });
        }

        const backdrop = st.backdropFilter || st.webkitBackdropFilter || '';
        if (backdrop.includes('blur(')) {
          const r = rectDe(el);
          if (r && r.width >= 100 && r.height >= 60) glassCards.push({ selector: selectorCorto(el), rect: r });
        }

        if (st.backgroundImage && st.backgroundImage.includes('gradient')) {
          const r = rectDe(el);
          if (r && gradientesRaw.length < 24) {
            gradientesRaw.push({ bg: st.backgroundImage, cls, selector: selectorCorto(el), rect: r });
          }
        }

        if (el.children.length === 1 && el.children[0].tagName?.toLowerCase() === 'svg') {
          const r = el.getBoundingClientRect();
          const br = parseFloat(st.borderRadius) || 0;
          const hasBg = st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)';
          if (r.width >= 32 && r.width <= 68 && Math.abs(r.width - r.height) <= 8 && br >= 8 && hasBg) {
            cajasIcono.push({ selector: selectorCorto(el), rect: rectDe(el) });
          }
        }
      }

      const gridsSimetricos = [];
      for (const el of document.querySelectorAll('div, section, ul')) {
        const st = getComputedStyle(el);
        if (st.display !== 'grid' && st.display !== 'flex') continue;
        const hijos = Array.from(el.children).filter((c) => {
          const r = c.getBoundingClientRect();
          return r.width > 160 && r.height > 90;
        });
        if (hijos.length === 3 || hijos.length === 4 || hijos.length === 6) {
          const widths = hijos.map((h) => Math.round(h.getBoundingClientRect().width));
          const sameWidth = Math.max(...widths) - Math.min(...widths) <= 12;
          const conSvg = hijos.filter((h) => h.querySelector('svg')).length;
          const conFotoReal = hijos.filter((h) => {
            const im = h.querySelector('img');
            return im && im.naturalWidth >= 240;
          }).length;
          const longitudes = hijos.map((h) => (h.innerText || '').trim().length);
          const avgLen = longitudes.reduce((a, b) => a + b, 0) / longitudes.length;
          const uniforme = avgLen > 40 && avgLen < 320 && longitudes.every((l) => Math.abs(l - avgLen) < avgLen * 0.42);
          if (sameWidth && conSvg >= Math.min(3, hijos.length) && conFotoReal === 0 && uniforme) {
            gridsSimetricos.push({
              count: hijos.length,
              conSvg,
              selector: selectorCorto(el),
              rect: rectDe(el),
              sample: (hijos[0].innerText || '').trim().slice(0, 120),
            });
          }
        }
      }

      const svgs = Array.from(document.querySelectorAll('svg'));
      let svgsIcono24 = 0;
      let svgsCustom = 0;
      for (const svg of svgs) {
        const vb = (svg.getAttribute('viewBox') || '').trim();
        const sw = svg.getAttribute('stroke-width') || getComputedStyle(svg).strokeWidth;
        const cls = typeof svg.className === 'object' ? svg.className.baseVal || '' : String(svg.className || '');
        if (vb === '0 0 24 24' && (sw === '2' || sw === '2px' || sw === '1.5' || /lucide/i.test(cls))) {
          svgsIcono24++;
        } else {
          const r = svg.getBoundingClientRect();
          if (r.width > 48 || r.height > 48) svgsCustom++;
        }
      }

      const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
        src: img.currentSrc || img.getAttribute('src') || '',
        w: img.naturalWidth || 0,
        h: img.naturalHeight || 0,
        rect: rectDe(img),
      }));
      const stockImgs = imgs.filter((i) => /images\.unsplash\.com|source\.unsplash\.com|images\.pexels\.com|picsum\.photos/i.test(i.src));
      const realLocalImgs = imgs.filter(
        (i) => i.w >= 250 && i.h >= 180 && !/unsplash|pexels|placeholder|picsum/i.test(i.src) && !i.src.startsWith('data:image/svg')
      );
      const ratiosUnicos = new Set(realLocalImgs.map((i) => Math.round((i.w / Math.max(1, i.h)) * 10) / 10)).size;

      const fuentesCargadas = [];
      for (const f of document.fonts || []) {
        if (f.status === 'loaded') fuentesCargadas.push(f.family.replace(/['"]/g, '').trim());
      }
      const googleFontsLinks = Array.from(document.querySelectorAll('link[href*="fonts.googleapis.com"]')).map((l) => l.href);

      const favicon = document.querySelector('link[rel*="icon"]')?.getAttribute('href') || '';
      const generatorMeta = document.querySelector('meta[name="generator"]')?.getAttribute('content') || '';
      const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';

      return {
        urlFinal: window.location.href,
        hostname: window.location.hostname.toLowerCase(),
        title,
        lang,
        palabras,
        textoVisible: textoVisible.slice(0, 40000),
        rawHtml,
        fondosCandidatos,
        bodyColor: bodyStyle.color,
        bodyFont: bodyStyle.fontFamily,
        h1: h1
          ? {
              text: (h1.innerText || '').trim().slice(0, 180),
              selector: selectorCorto(h1),
              fontFamily: h1Style.fontFamily,
              fontSize: parseFloat(h1Style.fontSize) || 0,
              textAlign: h1Style.textAlign,
              palabraSerifCursiva: h1PalabraSerifCursiva,
              rect: rectDe(h1),
            }
          : null,
        serifGrandeConCursiva,
        muestrasColor,
        etiquetasNumeradas: Array.from(new Set(etiquetasNumeradas)).slice(0, 8),
        encabezados,
        botones,
        pillSobreH1,
        eyebrowsMayus: eyebrowsMayus.slice(0, 8),
        blurBlobs: blurBlobs.slice(0, 6),
        glassCards: glassCards.slice(0, 8),
        gradientesRaw,
        cajasIcono: cajasIcono.slice(0, 12),
        puntosPulso: puntosPulso.slice(0, 6),
        gridsSimetricos: gridsSimetricos.slice(0, 4),
        mediaClasesPorElemento: elementosConClases ? +(totalClases / elementosConClases).toFixed(2) : 0,
        tailwindHits,
        svgsTotal: svgs.length,
        svgsIcono24,
        svgsCustom,
        imgsTotal: imgs.length,
        stockImgs: stockImgs.slice(0, 6),
        realLocalImgsCount: realLocalImgs.length,
        ratiosUnicos,
        familiasFuentes: Array.from(familiasFuentes),
        fuentesCargadas: Array.from(new Set(fuentesCargadas)),
        googleFontsLinks,
        favicon,
        generatorMeta,
        ogImage,
        alturaDocumento: document.documentElement.scrollHeight,
      };
    });

    // Clasificación de colores y degradados en un solo sitio (motor/senales/paleta.mjs)
    let fondoEfectivo = 'rgb(255, 255, 255)';
    for (const bg of crudos.fondosCandidatos || []) {
      const c = parsearRgb(bg);
      if (c && c.a >= 0.25) {
        fondoEfectivo = bg;
        break;
      }
    }
    let acentoTerracota = 0;
    for (const [bg, col, bdr] of crudos.muestrasColor || []) {
      if (esColorTerracota(bg) || esColorTerracota(col) || esColorTerracota(bdr)) {
        acentoTerracota++;
      }
    }
    const gradientesMorados = (crudos.gradientesRaw || [])
      .filter((g) => esGradienteIA(g.bg) || /(from-purple|from-violet|from-indigo|via-purple|to-pink|to-cyan)/.test(g.cls))
      .slice(0, 8)
      .map(({ selector, rect }) => ({ selector, rect }));

    const { fondosCandidatos, muestrasColor, gradientesRaw, ...restoCrudos } = crudos;
    const datos = {
      ...restoCrudos,
      fondoEfectivo,
      acentoTerracota,
      gradientesMorados,
    };

    /** La página entera para enseñarla en la ventana. Al recorrerla cargan fotos y secciones y todo puede moverse,
     *  así que se recuerda qué elemento era cada señal y se vuelve a medir justo antes de la foto. */
    /** Baja por la página como lo haría alguien y une lo que ve: así salen también las escenas que se quedan fijas al bajar. */
    async function capturarEntera(senales, alTrozo = () => {}) {
      const conSitio = senales.filter((s) => s.rect);
      try {
        const trozos = [];
        let paciencia = 5000; // ms de espera en total, para que una web larga no se eternice
        const instantanea = async () => (await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64');
        const prepara = (rects) => page.evaluate(async (rects) => {
          const mide = (el) => {
            const r = el.getBoundingClientRect();
            return {
              x: Math.max(0, Math.round(r.left + scrollX)),
              y: Math.max(0, Math.round(r.top + scrollY)),
              width: Math.round(Math.min(r.width, innerWidth)),
              height: Math.round(Math.min(r.height, 900)),
            };
          };
          const clave = (r) => [r.x, r.y, r.width, r.height].join();
          const buscados = new Set(rects.map(clave));
          const dueno = new Map();
          for (const el of document.body.querySelectorAll('*')) {
            const c = clave(mide(el));
            if (buscados.has(c) && !dueno.has(c)) dueno.set(c, el);
          }
          const espera = (ms) => new Promise((r) => setTimeout(r, ms));
          for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < 24; y += 800, n++) {
            window.scrollTo({ top: y, behavior: 'instant' });
            await espera(40);
          }
          window.scrollTo({ top: 0, behavior: 'instant' });
          await espera(350);
          return rects.map((r) => {
            const el = dueno.get(clave(r));
            const m = el?.isConnected ? mide(el) : null;
            return m && m.width >= 4 && m.height >= 4 ? m : r;
          });
        }, rects);
        const nuevos = await prepara(conSitio.map((s) => s.rect));
        conSitio.forEach((s, i) => { s.rect = nuevos[i]; });
        for (let y = 0, alto = 1; y < alto; y += 900) {
          const visto = await page.evaluate(async (y) => {
            window.scrollTo({ top: y, behavior: 'instant' });
            // Las barras fijas saldrían repetidas en cada trozo; las escenas fijas, que ocupan la pantalla, se quedan.
            if (y) for (const el of document.body.querySelectorAll('*')) {
              const r = el.getBoundingClientRect();
              if (r.height < 260 && !('nbhBarra' in el.dataset) && /fixed|sticky/.test(getComputedStyle(el).position)) {
                el.dataset.nbhBarra = el.getAttribute('style') || '';
                el.style.setProperty('transition', 'none', 'important');
                el.style.setProperty('opacity', '0', 'important');
              }
            }
            await new Promise((r) => setTimeout(r, 150));
            return { y: Math.round(scrollY), alto: Math.max(document.documentElement.scrollHeight, innerHeight) };
          }, y);
          alto = Math.min(visto.alto, ALTO_MAXIMO);
          // Si algo se está moviendo (textos que aparecen al bajar), espera a que pare; con un tope, porque hay cosas que no paran nunca.
          let src = await instantanea();
          for (const tope = Date.now() + 800; Date.now() < tope && paciencia > 0;) {
            const t0 = Date.now();
            await page.waitForTimeout(140);
            const otra = await instantanea(), quieta = otra === src;
            src = otra;
            paciencia -= Date.now() - t0;
            if (quieta) break;
          }
          trozos.push({ y: visto.y, src });
          alTrozo({ y: visto.y, alto, src });
          if (visto.y < y) break; // ya no baja más
          if (y + 900 >= alto) break;
        }
        await page.evaluate(() => {
          for (const el of document.querySelectorAll('[data-nbh-barra]')) { el.setAttribute('style', el.dataset.nbhBarra); delete el.dataset.nbhBarra; }
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        return await une(trozos);
      } catch {
        return null;
      }
    }

    async function une(trozos) {
      const hoja = await page.context().newPage();
      try {
        const alto = Math.min(ALTO_MAXIMO, trozos.at(-1).y + 900);
        return await hoja.evaluate(async ({ trozos, alto }) => {
          const lienzo = Object.assign(document.createElement('canvas'), { width: 1440, height: alto }), pincel = lienzo.getContext('2d');
          for (const t of trozos) {
            const img = new Image();
            img.src = 'data:image/jpeg;base64,' + t.src;
            await img.decode();
            pincel.drawImage(img, 0, t.y);
          }
          return lienzo.toDataURL('image/jpeg', 0.84).split(',')[1];
        }, { trozos, alto });
      } finally { await hoja.close(); }
    }

    async function recortar(rect) {
      if (!rect || rect.width < 10 || rect.height < 10) return null;
      try {
        const pad = 24;
        const x = Math.max(0, rect.x - pad);
        const y = Math.max(0, rect.y - pad);
        const width = Math.min(1440 - x, Math.max(180, rect.width + pad * 2));
        const height = Math.min(520, Math.max(90, rect.height + pad * 2));
        if (width < 20 || height < 20) return null;

        const necesitaScroll = y > 80;
        const scrollY = await page.evaluate((targetY) => {
          if (targetY > 80) {
            document.querySelectorAll('header, nav').forEach((el) => {
              const pos = getComputedStyle(el).position;
              if (pos === 'fixed' || pos === 'sticky') el.dataset.nbhHidden = (el.style.visibility = 'hidden');
            });
          }
          window.scrollTo(0, Math.max(0, targetY - 60));
          return window.scrollY;
        }, y);
        await page.waitForTimeout(70);

        const buf = await page.screenshot({
          type: 'jpeg',
          quality: 82,
          clip: {
            x,
            y: Math.max(0, y - scrollY),
            width,
            height: Math.min(height, 900 - Math.max(0, y - scrollY)),
          },
        });

        if (necesitaScroll) {
          await page.evaluate(() => {
            document.querySelectorAll('[data-nbh-hidden]').forEach((el) => {
              el.style.visibility = '';
              delete el.dataset.nbhHidden;
            });
          });
        }
        return buf.toString('base64');
      } catch {
        return null;
      }
    }

    return {
      status: response ? response.status() : 200,
      capturaHero,
      datos,
      recortar,
      capturarEntera,
      cerrar: () => browser.close(),
    };
  } catch (err) {
    await browser.close();
    throw err;
  }
}
