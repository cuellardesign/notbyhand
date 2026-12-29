// Informe en una sola página HTML: se abre en cualquier navegador, sin Internet, y se imprime o se guarda en PDF.
import fs from 'node:fs';
import { calcularPuntuacion } from './puntuacion.mjs';
import { ordena } from '../app/orden.js';
import { claro } from '../app/claro.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fuente = (f) => { try { return fs.readFileSync(new URL(`../app/fuentes/${f}.woff2`, import.meta.url)).toString('base64'); } catch { return ''; } };

const TEXTOS = {
  es: {
    guardar: 'Guardar en PDF', primero: 'Empieza por aquí', primeroSub: 'Lo que más pesa en el resultado.', apartados: 'Por apartados',
    vista: 'Dónde se ve', escrito: 'En el texto y el código', oficio: 'Hecho con oficio', parece: 'Parece hecha con IA', cambialo: 'Cómo arreglarlo', prueba: 'Prueba directa',
    nada: 'Nada que marcar', nadaSub: 'No significa que se haya hecho a mano: solo que no se han visto las señales típicas.',
    pie: 'Es orientativo: nadie puede asegurar cómo se hizo una web.', senales: (n) => (n === 1 ? '1 señal' : `${n} señales`),
    rastro: (g) => `Huella clara de IA: lleva el rastro de ${g}.`,
  },
  en: {
    guardar: 'Save as PDF', primero: 'Start here', primeroSub: 'What weighs most in the result.', apartados: 'By area',
    vista: 'Where it shows', escrito: 'In the copy and code', oficio: 'Made with craft', parece: 'Looks made with AI', cambialo: 'How to fix it', prueba: 'Direct proof',
    nada: 'Nothing to mark', nadaSub: 'That doesn’t mean it was made by hand: only that none of the usual signs were seen.',
    pie: 'This is a guide: nobody can be sure how a site was made.', senales: (n) => (n === 1 ? '1 sign' : `${n} signs`),
    rastro: (g) => `Clear AI fingerprint: it carries traces of ${g}.`,
  },
};

/** Alto de un JPEG, leído de su cabecera. */
function altoJpeg(base64) {
  const b = Buffer.from(base64, 'base64');
  for (let i = 2; i < b.length - 9; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i] !== 0xff) break;
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return b.readUInt16BE(i + 5);
  }
  return 900;
}

/** Varias señales suelen hablar del mismo sitio: se enseña una vez, con todas al lado. */
function porSitio(senales) {
  const grupos = [];
  for (const s of senales) {
    const igual = grupos.find(({ rect: a }) => {
      const b = s.rect;
      const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      return w > 0 && h > 0 && (w * h) / (a.width * a.height + b.width * b.height - w * h) > 0.6;
    });
    if (igual) igual.senales.push(s); else grupos.push({ rect: s.rect, senales: [s] });
  }
  return grupos;
}

/** Contorno limpio de esquinas redondas. En el informe no va a mano, como en la ventana. */
const contorno = ({ x, y, w, h }, radio, grosor) => `<rect class="contorno" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(radio, w / 2, h / 2).toFixed(1)}" stroke-width="${grosor.toFixed(1)}"/>`;

/** Un recorte de la foto de la página con la señal rodeada. */
function recorte(rect, alto) {
  const w = Math.min(1440, Math.max(560, rect.width + 120)), h = Math.min(alto, Math.max(w * 0.42, Math.min(rect.height + 110, w * 0.95)));
  const x = Math.max(0, Math.min(1440 - w, rect.x + rect.width / 2 - w / 2)), y = Math.max(0, Math.min(alto - h, rect.y - Math.max(55, (h - rect.height) / 2)));
  const m = 12, u = w / 620;
  const caja = { x: Math.max(8, rect.x - x - m), y: Math.max(8, rect.y - y - m) };
  caja.w = Math.min(w - 8 - caja.x, rect.width + m * 2);
  caja.h = Math.min(h - 8 - caja.y, rect.height + m * 2);
  const pos = (v, hueco) => (hueco > 0 ? (v / hueco) * 100 : 0).toFixed(3);
  return `<figure class="foto" style="aspect-ratio:${w.toFixed(0)}/${h.toFixed(0)};background-size:${((1440 / w) * 100).toFixed(3)}% auto;background-position:${pos(x, 1440 - w)}% ${pos(y, alto - h)}%"><svg viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" aria-hidden="true">${contorno(caja, 14 * u, 3.5 * u)}</svg></figure>`;
}

export function generarInformeHtml(analisis, lang = 'es') {
  const l = lang === 'en' ? 'en' : 'es', t = TEXTOS[l];
  const punt = analisis.puntuacion?.noAnalizable ? analisis.puntuacion : calcularPuntuacion(analisis.senales, analisis.signosHumanos, analisis.descartadas || []);
  const fuera = new Set(analisis.descartadas || []);
  const senales = ordena(analisis.senales).filter((s) => !fuera.has(s.id)).map((s) => ({ ...s, ...claro(s, l) })); // el número es el mismo que en la ventana
  const foto = analisis.capturaEntera || analisis.capturaHero;
  const alto = foto ? altoJpeg(foto) : 900;
  const prueba = senales.find((s) => s.tipo === 'prueba');
  const veredicto = prueba ? t.rastro(analisis.senales.find((s) => s.id === prueba.id).cita) : punt.veredicto[l].replace(' — ', ': ');
  const conSitio = senales.filter((s) => s.rect), sinSitio = senales.filter((s) => !s.rect);
  const primeras = [...senales].sort((a, b) => (b.tipo === 'prueba') - (a.tipo === 'prueba') || b.peso - a.peso).slice(0, 3);
  const cifra = punt.global === null ? '–' : String(punt.global);
  const anchoCifra = 57 * cifra.length + 110;

  const senal = (s) => `<article class="senal">
        <h3>${s.n ? `<b>${s.n}</b>` : ''}<span>${esc(s.titulo)}</span></h3>
        <p>${esc(s.fallo)}</p>
        ${s.cita && !s.rect ? `<q>${esc(s.cita)}</q>` : ''}
        <div class="arreglo"><h4>${t.cambialo}</h4><p>${esc(s.arreglo)}</p></div>
      </article>`;

  const cuerpo = punt.noAnalizable ? '' : `
    ${senales.length ? `<section class="primero">
      <header><h2>${t.primero}</h2><p>${t.primeroSub}</p></header>
      <ol>${primeras.map((s) => `<li><h3>${esc(s.titulo)}</h3><p>${esc(s.arreglo)}</p></li>`).join('')}</ol>
    </section>` : `<section class="primero"><header><h2>${t.nada}</h2><p>${t.nadaSub}</p></header></section>`}
    ${senales.length ? `<section class="apartados"><h2>${t.apartados}</h2><dl>${punt.porArea.map((a) => `<div><dt>${esc(a.nombre[l])}</dt><dd><i style="--v:${a.nota}"></i><span>${a.nota} %</span></dd></div>`).join('')}</dl></section>` : ''}
    ${conSitio.length ? `<section><h2 class="grande">${t.vista}</h2>${porSitio(conSitio).map((g) => `<div class="sitio">${foto ? recorte(g.rect, alto) : ''}<div class="dichas">${g.senales.map(senal).join('')}</div></div>`).join('')}</section>` : ''}
    ${sinSitio.length ? `<section><h2 class="grande">${t.escrito}</h2><div class="escritas">${sinSitio.map(senal).join('')}</div></section>` : ''}
    ${(analisis.signosHumanos || []).length ? `<section class="oficio"><h2>${t.oficio}</h2><ul>${analisis.signosHumanos.map((h) => `<li>${esc(h.titulo[l])}</li>`).join('')}</ul></section>` : ''}`;

  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(analisis.host)} · NotByHand</title>
<style>
@font-face { font-family: Bricolage; src: url(data:font/woff2;base64,${fuente('bricolage')}) format('woff2'); font-weight: 200 800; }
@font-face { font-family: Jost; src: url(data:font/woff2;base64,${fuente('jost')}) format('woff2'); font-weight: 100 900; }
:root { --papel: #f3f1ec; --tinta: #17181a; --suave: #5f5d58; --linea: #d3d0c8; --lapiz: #ff5a3a; }
* { box-sizing: border-box; margin: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
body { background: var(--papel); color: var(--tinta); font: 400 18px/1.45 Jost, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
h1, h2, h3 { font-family: Bricolage, system-ui, sans-serif; letter-spacing: -0.025em; line-height: 1.08; text-wrap: balance; }
p { text-wrap: pretty; }
ul, ol { list-style: none; padding: 0; }
.contorno { fill: none; stroke: var(--lapiz); }
.portada { display: grid; grid-template-rows: auto 1fr; min-height: 100vh; padding: 30px clamp(28px, 6vw, 110px) 0; background: #131415; color: var(--papel); overflow: hidden; }
.barra { display: flex; justify-content: space-between; align-items: center; gap: 20px; color: #a9a7a1; }
.barra strong { font: 700 21px/1 Bricolage, sans-serif; color: var(--papel); }
.barra button { min-height: 44px; padding: 0 20px; border: 0; border-radius: 10px; background: #2a2b2e; color: var(--papel); font: 550 17px/1 Jost, sans-serif; cursor: pointer; }
.barra button:hover { background: #393a3e; }
.barra button:focus-visible { outline: 2.5px solid var(--papel); outline-offset: 3px; }
.frente { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr); gap: clamp(36px, 5vw, 90px); align-items: end; padding-top: 5vh; }
.dicho { align-self: center; padding-bottom: 7vh; }
.nota { display: block; width: min(100%, ${anchoCifra * 2}px); margin-left: -14px; overflow: visible; }
.nota text { font: 780 100px/1 Bricolage, sans-serif; letter-spacing: -0.055em; fill: var(--papel); }
.portada h1 { margin-top: 5vh; font-size: clamp(32px, 3.5vw, 56px); font-weight: 700; }
.portada .web { margin-top: 20px; font-size: 21px; color: #c9c7c1; overflow-wrap: anywhere; }
.pagina { height: 74vh; border-radius: 12px 12px 0 0; background: url(data:image/jpeg;base64,${foto || ''}) 0 0 / 100% auto no-repeat; }
main { max-width: 1240px; margin: 0 auto; padding: 0 clamp(28px, 5vw, 60px) 90px; }
section { padding-top: clamp(64px, 9vh, 110px); }
h2 { font-size: clamp(30px, 3.2vw, 46px); font-weight: 750; }
h2.grande { margin-bottom: 46px; }
.primero header p { margin-top: 10px; font-size: 20px; color: var(--suave); }
.primero ol { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(28px, 4vw, 60px); margin-top: 40px; }
.primero li { padding-top: 18px; border-top: 4px solid var(--lapiz); }
.primero h3 { font-size: 25px; }
.primero li p { margin-top: 12px; }
.apartados { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 40px; }
.apartados h2 { font-size: 30px; }
.apartados dl > div { display: grid; grid-template-columns: 11em 1fr; gap: 20px; align-items: center; padding: 11px 0; }
.apartados dt { font-weight: 500; }
.apartados dd { display: flex; align-items: center; gap: 14px; font-variant-numeric: tabular-nums; }
.apartados i { flex: 0 0 calc((100% - 74px) * var(--v) / 100); height: 7px; border-radius: 7px; background: var(--lapiz); }
.sitio { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(30px, 4vw, 60px); align-items: start; padding: 42px 0; border-top: 1.5px solid var(--linea); }
.foto { position: sticky; top: 30px; border-radius: 10px; background: url(data:image/jpeg;base64,${conSitio.length ? foto : ''}) no-repeat; overflow: hidden; }
.foto svg { display: block; width: 100%; height: 100%; }
.dichas { display: grid; gap: 38px; }
.senal { break-inside: avoid; }
.senal h3 { display: flex; gap: 13px; font-size: 24px; font-weight: 700; }
.senal h3 b { flex: none; display: grid; place-items: center; width: 32px; height: 32px; margin-top: -2px; border-radius: 50%; background: var(--lapiz); font: 650 17px/1 Jost, sans-serif; letter-spacing: 0; }
.senal p { margin-top: 11px; }
.senal .arreglo { margin-top: 15px; padding: 14px 18px 16px; border-radius: 10px; background: #e5e2da; }
.arreglo h4 { font: 700 17px/1.2 Bricolage, sans-serif; }
.senal .arreglo p { margin-top: 5px; }
.parece { margin-bottom: 18px; font: 650 clamp(22px, 2vw, 30px)/1.1 Bricolage, sans-serif; letter-spacing: -0.02em; }
.senal q { display: block; margin-top: 13px; padding-left: 15px; border-left: 4px solid var(--lapiz); quotes: none; font-size: 21px; font-weight: 450; line-height: 1.3; overflow-wrap: anywhere; }
.escritas { columns: 2; column-gap: clamp(36px, 5vw, 80px); }
.escritas .senal { padding: 26px 0 32px; border-top: 1.5px solid var(--linea); }
.oficio ul { margin-top: 26px; font-size: 21px; }
.oficio li { position: relative; padding: 7px 0 7px 36px; }
.oficio li::before { content: ''; position: absolute; left: 7px; top: 12px; width: 8px; height: 15px; border: solid var(--lapiz); border-width: 0 3.5px 3.5px 0; rotate: 42deg; }
footer { margin-top: 90px; padding-top: 22px; border-top: 1.5px solid var(--linea); color: var(--suave); }
@media (max-width: 820px) { .frente, .primero ol, .apartados, .sitio { grid-template-columns: minmax(0, 1fr); } .pagina { height: 46vh; } .escritas { columns: 1; } .foto { position: relative; top: 0; } }
@media print {
  @page { size: A4; margin: 14mm 0; } @page :first { margin: 0; }
  body { font-size: 11pt; background: #fff; } .barra button { display: none; } main { padding: 0 14mm; }
  .portada { min-height: 0; height: 295mm; padding: 14mm 14mm 0; break-after: page; }
  .frente { grid-template-columns: 1fr; align-content: space-between; padding-top: 16mm; } .dicho { align-self: start; padding: 0; } .nota { width: 100mm; } .pagina { height: 112mm; }
  .portada h1 { font-size: 27pt; margin-top: 12mm; } section { padding-top: 12mm; } .primero, .apartados, .oficio { break-inside: avoid; }
  .foto { position: relative; top: 0; break-inside: avoid; } .sitio { grid-template-columns: 1fr 1fr; padding: 8mm 0; gap: 8mm; break-inside: avoid; } h2 { break-after: avoid; font-size: 22pt; } h2.grande { margin-bottom: 7mm; }
  .senal h3 { font-size: 14pt; } .senal q { font-size: 12pt; } .primero h3 { font-size: 14pt; }
}
</style>
</head>
<body>
  <div class="portada">
    <div class="barra"><strong>NotByHand</strong><button type="button" onclick="print()">${t.guardar}</button></div>
    <div class="frente">
      <div class="dicho">
        ${punt.global === null ? '' : `<p class="parece">${t.parece}</p>`}
        <svg class="nota" viewBox="0 0 ${anchoCifra} 112" role="img" aria-label="${cifra} %"><text x="24" y="90">${cifra}<tspan dx="5" font-size="50">%</tspan></text>${punt.global > 0 ? contorno({ x: 3, y: 3, w: anchoCifra - 6, h: 106 }, 53, 4.5) : ''}</svg>
        <h1>${esc(veredicto)}</h1>
        <p class="web">${esc(analisis.host)}<br>${new Date(analisis.fecha).toLocaleDateString(l === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}${senales.length ? ` · ${t.senales(senales.length)}` : ''}</p>
      </div>
      <div class="pagina" role="img" aria-label="${esc(analisis.host)}"></div>
    </div>
  </div>
  <main>${cuerpo}
    <footer>${t.pie}</footer>
  </main>
</body>
</html>`;
}
