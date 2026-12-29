import { $, $$, esc, pide, cambia, quieto, trazo } from './util.js';
import { Escena } from './escena.js';
import { TEXTOS, fallo } from './textos.js';
import { ordena } from './orden.js';
import { claro } from './claro.js';

const casa = $('#app');
const guardado = localStorage.getItem('notbyhand_lang');
let lang = guardado || (navigator.language?.startsWith('es') ? 'es' : 'en');
let t = TEXTOS[lang];

let vista = 'inicio';   // inicio | mirando | resultado | sin-nota
let analisis = null;    // lo que se está viendo
let senales = [];       // sus señales, ordenadas y numeradas
let elegida = null;
let escena = null;
let marcha = null;      // { clave, corta, objetivo, reloj }
let direccion = '', error = '';

const CASILLAS = { prueba: 'pruebas', indicio: 'indicios', escrito: 'escrito' };
const foto = (id, cual) => `/api/foto/${encodeURIComponent(id)}/${cual}`;
const di = (texto) => { $('#voz').textContent = texto; };
const fuera = () => new Set(analisis?.descartadas || []);

function icono(d) { return `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; }
const ATRAS = icono('M14 6l-6 6 6 6'), SALE = icono('M9 6h9v9M18 6L7 17'), OTRA = icono('M19 12a7 7 0 1 1-2.1-5M19 4v4h-4');

const marca = () => `<button class="logo" data-a="inicio" aria-label="NotByHand"><img src="icono.svg" alt=""><span>NotByHand</span></button>`;
const idiomas = () => `<div class="idiomas">${['es', 'en'].map((l) => `<button data-lang="${l}" aria-pressed="${l === lang}">${l.toUpperCase()}</button>`).join('')}</div>`;

/* ---------- Inicio ---------- */

async function inicio() {
  cierraEscena();
  const { lista = [] } = await pide('/api/historial').catch(() => ({}));
  await cambia(() => {
    vista = 'inicio';
    document.title = 'NotByHand';
    casa.innerHTML = `<main class="inicio">
      <header>${marca()}${idiomas()}</header>
      <section>
        <h1>${esc(t.titulo[0])} <span class="ceñida">${esc(t.titulo[1])}</span></h1>
        <p class="sub">${esc(t.sub)}</p>
        <form class="campo${error ? ' mal' : ''}" novalidate>
          <input name="url" type="text" inputmode="url" autocomplete="off" spellcheck="false" aria-label="${esc(t.etiqueta)}" placeholder="${esc(t.ejemplo)}" value="${esc(direccion)}"${error ? ' aria-describedby="pega" aria-invalid="true"' : ''}>
          <button>${esc(t.mirar)}</button>
        </form>
        <p class="pega" id="pega" role="alert">${esc(error)}</p>
        <p class="demos">${esc(t.prueba)} <button data-demo="ia">${esc(t.demoIA)}</button> · <button data-demo="humana">${esc(t.demoHumana)}</button></p>
      </section>
      ${lista.length ? `<section class="ultimas"><h2>${esc(t.recientes)}</h2><ul>${lista.slice(0, 8).map((h) => `<li><button data-abrir="${esc(h.id)}"><img src="${foto(h.id, 'entera')}" alt=""><strong>${esc(h.host)}</strong><small>${h.global === null ? '–' : `${h.global} %`}</small></button></li>`).join('')}</ul></section>` : ''}
    </main>`;
  });
  const palabra = $('.ceñida'), { offsetWidth: w, offsetHeight: h } = palabra;
  palabra.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="lapiz" pathLength="1" d="${trazo({ x: -h * 0.2, y: -h * 0.02, w: w + h * 0.34, h: h * 1.1 }, h / 60, 7)}"/></svg>`);
  const campo = $('.campo input');
  campo.addEventListener('input', () => { direccion = campo.value; if (error) { error = ''; $('.pega').textContent = ''; $('.campo').classList.remove('mal'); } });
  $('.campo').addEventListener('submit', (e) => { e.preventDefault(); if (direccion.trim()) mira({ url: direccion.trim() }); else campo.focus(); });
  campo.focus();
}

/* ---------- La mesa: la misma para mirar y para el resultado, así la web no se mueve del sitio ---------- */

function mesa(panel, cabeza) {
  return `<div class="mesa">
    <aside class="panel">${panel}</aside>
    <main class="hoja">
      <header>${cabeza}</header>
      <div class="escena"><div class="plano"><img alt=""><div class="velos"></div><div class="marcas"></div></div>
        <button class="vuelve" data-a="vuelve">${esc(t.volver)}</button><nav class="carril" aria-hidden="true"></nav></div>
    </main></div>`;
}

function abreEscena() {
  cierraEscena();
  escena = new Escena($('.escena'), { alPulsar: elige });
}
function cierraEscena() { escena?.cierra(); escena = null; }

const PASOS = ['abriendo', 'capturando', 'leyendo', 'analizando', 'recorriendo', 'recortando'];

async function mira(objetivo) {
  corta();
  const esta = marcha = { clave: crypto.randomUUID(), corta: new AbortController(), objetivo };
  const nombre = objetivo.url ? objetivo.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : objetivo.ejemplo === 'ia' ? t.demoIA : t.demoHumana;
  error = '';
  // Lo que has escrito es lo que viaja a la mesa y se queda en grande mientras se abre.
  const campo = $('.campo input');
  if (campo && objetivo.url) {
    campo.closest('.campo').insertAdjacentHTML('beforeend', `<span class="viajero">${esc(nombre)}</span>`);
    campo.style.color = 'transparent';
  } else if (campo) $(`[data-demo="${objetivo.ejemplo}"]`).style.viewTransitionName = 'direccion';
  await cambia(() => {
    vista = 'mirando';
    analisis = null; elegida = null;
    casa.innerHTML = mesa(`<div class="arriba">${marca()}</div>
      <ol class="pasos">${PASOS.map((p) => `<li data-paso="${p}">${esc(t.pasos[p])}</li>`).join('')}</ol>
      <div class="abajo"><button class="boton" data-a="cancela">${esc(t.cancelar)}</button></div>`, `<h1>${esc(t.mirando)} ${esc(nombre)}</h1><p class="van"></p>`);
    $('.escena').insertAdjacentHTML('afterbegin', `<div class="abriendo" aria-hidden="true"><p>${esc(nombre)}<svg viewBox="0 0 400 24" preserveAspectRatio="none"><path class="lapiz" pathLength="1" d="M4 13C60 6 96 17 150 11S262 8 300 13s70 3 96-3"/></svg></p></div>`);
    abreEscena();
  });
  di(`${t.mirando} ${nombre}`);
  sigue(esta);
  try {
    const r = await pide('/api/analizar', { ...objetivo, clave: esta.clave }, esta.corta.signal);
    if (marcha !== esta) return;
    marcha = null;
    ensena(r, true);
  } catch (e) {
    if (marcha !== esta) return;
    marcha = null;
    if (e.name === 'AbortError') return;
    error = fallo(e.message, t);
    inicio();
  }
}

/** Pregunta por dónde va: los pasos y la foto son los de verdad. */
async function sigue(esta) {
  let conFoto = false, vistos = 0, van = 0;
  while (marcha === esta) {
    const p = await pide(`/api/progreso/${esta.clave}`).catch(() => null);
    if (marcha !== esta || !p) return;
    const va = PASOS.indexOf(p.paso);
    if (va >= 0) $$('.pasos li').forEach((li, i) => { li.className = i < va ? 'hecho' : i === va ? 'va' : ''; });
    if (p.foto && !conFoto) { conFoto = true; await escena?.pon(`/api/progreso/${esta.clave}/foto`); }
    while (marcha === esta && vistos < p.trozos.length) { await escena?.trozo(`/api/progreso/${esta.clave}/${vistos}`, p.trozos[vistos], p.alto);
      // Las señales se clavan cuando la cámara pasa por ellas: es el momento en que se ven.
      if (!vistos++ && marcha === esta) {
        const { senales: halladas } = await pide(`/api/progreso/${esta.clave}?senales`).catch(() => ({}));
        if (marcha === esta && halladas) escena?.marca(nombradas(halladas).filter((s) => s.rect), true, () => { const c = $('.van'); if (c) c.textContent = t.van(++van); });
      }
    }
    await new Promise((r) => setTimeout(r, 90));
  }
}

function corta() { const m = marcha; marcha = null; m?.corta.abort(); }

/* ---------- Resultado ---------- */

const nombradas = (lista) => ordena(lista).map((s) => { const c = claro(s, lang); return { ...s, ...c, nombre: c.titulo }; });
function prepara() { senales = nombradas(analisis.senales); }

/** De «a mano» a «con IA», con una raya de lápiz donde cae la nota. */
const escala = (v) => `<div class="escala" style="--v:${v}" aria-hidden="true"><i></i><span>${esc(t.aMano)}</span><span>${esc(t.conIA)}</span></div>`;

function veredicto() {
  const prueba = senales.find((s) => s.tipo === 'prueba' && !fuera().has(s.id));
  return prueba ? t.rastro(analisis.senales.find((s) => s.id === prueba.id).cita) : analisis.puntuacion.veredicto[lang].replace(' — ', ': ');
}

function fila(s) {
  const no = fuera().has(s.id);
  return `<li><button class="fila${no ? ' fuera' : ''}" data-ver="${esc(s.id)}" aria-pressed="${elegida === s.id}"><b class="${s.n ? 'num' : 'sin'}" aria-hidden="true">${s.n || ''}</b><span><em>${esc(s.nombre)}</em>${!s.rect && s.cita ? `<q>${esc(s.cita)}</q>` : ''}</span></button></li>`;
}

function lista() {
  const grupos = Object.entries(CASILLAS).map(([tipo, clave]) => {
    const suyas = senales.filter((s) => s.tipo === tipo);
    return suyas.length ? `<section><h2>${esc(t[clave])}</h2><ul>${suyas.map(fila).join('')}</ul></section>` : '';
  }).join('');
  const oficio = analisis.signosHumanos || [];
  return `${grupos || `<section class="nada"><h2>${esc(t.nada)}</h2><p>${esc(t.nadaSub)}</p></section>`}
    ${oficio.length ? `<section class="oficio"><h2>${esc(t.humano)}</h2><ul>${oficio.map((h) => `<li>${esc(h.titulo[lang])}</li>`).join('')}</ul></section>` : ''}`;
}

async function ensena(r, recien = false) {
  const seguia = recien && vista === 'mirando';
  analisis = r; elegida = null;
  prepara();
  const { noAnalizable, global } = r.puntuacion;
  document.title = `${r.host} · NotByHand`;
  const abrir = /^https?:/i.test(r.url) ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(t.abrir)}${SALE}</a>` : '';
  const arriba = `<div class="arriba">${marca()}<button class="enlace" data-a="inicio">${ATRAS}${esc(t.todas)}</button></div><p class="sitio"><strong title="${esc(r.host)}">${esc(r.host)}</strong>${abrir}</p>`;
  const abajo = `<div class="abajo">${noAnalizable ? '' : `<a class="boton" href="/api/informe/${encodeURIComponent(r.id)}?ver=1&lang=${lang}" target="_blank" rel="noopener">${esc(t.informe)}</a>`}<div><button class="enlace" data-a="otra">${OTRA}${esc(noAnalizable ? t.reintentar : t.otra)}</button>${idiomas()}</div></div>`;

  if (noAnalizable) {
    const cod = /^http-(\d+)/.exec(r.puntuacion.motivo)?.[1];
    const motivo = cod ? t.motivos.http(cod) : t.motivos[r.puntuacion.motivo] || t.motivos.vacia;
    await cambia(() => {
      cierraEscena(); vista = 'sin-nota';
      casa.innerHTML = mesa(`${arriba}<div class="lista motivo"><p>${esc(motivo)}</p><p>${esc(t.sinNota)}</p></div>${abajo}`, `<h1>${esc(t.noSePudo)}</h1>`);
      abreEscena();
    });
    escena?.pon(foto(r.id, 'hero'));
    di(`${t.noSePudo}. ${motivo}`);
    return;
  }

  const panel = `${arriba}<div class="lista">${lista()}</div>${abajo}`;
  const cabeza = `<h1>${esc(veredicto())}</h1><div class="cuanto" title="${esc(`${t.nota}. ${t.aviso}`)}"><div><p>${esc(t.parece)}</p>${escala(global)}</div><p class="nota"><output>${global}</output> %</p></div>`;
  if (seguia) {
    // La web ya está en la mesa. Primero, la cifra a lo grande; luego se va a su sitio y entra lo demás.
    for (const li of $$('.pasos li')) li.className = 'hecho';
    $('.abajo').style.visibility = 'hidden';
    const mia = escena;
    await Promise.all([mia.pon(foto(r.id, 'entera')), mia.llega()]);
    if (senales.length && $('.van')) $('.van').textContent = t.van(senales.length); // ahora también las del texto y el código
    if (escena !== mia) return;
    mia.sube();
    await cifra(global);
    if (escena !== mia) return;
    await cambia(() => {
      vista = 'resultado';
      $('.cifra').remove();
      $('.panel').innerHTML = panel;
      $('.hoja > header').innerHTML = cabeza;
    });
  } else {
    await cambia(() => {
      cierraEscena(); vista = 'resultado';
      casa.innerHTML = mesa(panel, cabeza);
      abreEscena();
    });
  }
  const ahora = r.id;
  if (!seguia) await escena?.pon(foto(r.id, 'hero'));
  await escena?.pon(foto(r.id, 'entera'));
  if (analisis?.id !== ahora || !escena) return;
  escena.marca(senales.filter((s) => s.rect), false);
  escena.apaga(fuera());
  di(`${veredicto()} ${global} %`);
}

/** El momento de la nota: cuenta hasta la cifra, la rodea a lápiz y deja leer el veredicto. Un clic o una tecla lo salta. */
async function cifra(global) {
  const caja = $('.escena');
  caja.insertAdjacentHTML('beforeend', `<div class="cifra"><p class="parece">${esc(t.parece)}</p><p class="grande"><span><output>0</output><small>%</small></span></p>${escala(0)}<p class="dice">${esc(veredicto())}</p></div>`);
  const el = $('.cifra'), num = $('output', el), palabra = $('.grande span', el);
  num.style.minWidth = `${String(global).length}ch`;
  const espera = (ms) => new Promise((listo) => {
    const fin = () => { clearTimeout(reloj); el.removeEventListener('click', salta); removeEventListener('keydown', salta); listo(); };
    const salta = () => { saltada = true; fin(); };
    const reloj = setTimeout(fin, saltada ? 0 : ms);
    el.addEventListener('click', salta); addEventListener('keydown', salta);
  });
  let saltada = false;
  await espera(quieto.matches ? 0 : 450);
  cuenta(num, global, 900);
  $('.escala', el).style.setProperty('--v', global);
  await espera(quieto.matches ? 0 : 950);
  if (!el.isConnected) return;
  const { offsetWidth: w, offsetHeight: h } = palabra;
  if (global > 0) palabra.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="lapiz" pathLength="1" d="${trazo({ x: -h * 0.22, y: h * 0.02, w: w + h * 0.44, h: h * 0.98 }, h / 60, 7)}"/></svg>`);
  el.classList.add('dicha');
  await espera(2300);
}

function tarjeta(s) {
  const no = fuera().has(s.id);
  const el = document.createElement('article');
  el.className = `tarjeta${s.rect ? '' : ' suelta'}`;
  el.setAttribute('aria-label', s.nombre);
  el.innerHTML = `<header><p>${s.n ? `<b>${s.n}</b>` : ''}${esc(t.pesa[s.gravedad] || t.pesa.media)}</p><button data-a="entera" aria-label="${esc(t.cerrar)}">${icono('M6 6l12 12M18 6L6 18')}</button></header>
    <h2>${esc(s.nombre)}</h2><p>${esc(s.fallo)}</p>${!s.rect && s.cita ? `<q>${esc(s.cita)}</q>` : ''}
    <div class="arreglo"><h3>${esc(t.comoSeArregla)}</h3><p>${esc(s.arreglo)}</p></div>
    <footer><button class="paso" data-a="anterior" aria-label="${esc(t.anterior)}">${icono('M14 6l-6 6 6 6')}</button><button class="paso" data-a="siguiente" aria-label="${esc(t.siguiente)}">${icono('M10 6l6 6-6 6')}</button><button class="enlace" data-a="descarta">${esc(no ? t.contar : t.noContar)}</button></footer>`;
  return el;
}

function quitaTarjeta() { for (const v of $$('.tarjeta:not(.se-va)')) { v.classList.add('se-va'); v.inert = true; setTimeout(() => v.remove(), 180); } }

function elige(id, viajando = true) {
  const s = senales.find((x) => x.id === id);
  if (!s || !escena) return;
  const misma = elegida === id;
  elegida = id;
  for (const f of $$('.fila')) f.setAttribute('aria-pressed', f.dataset.ver === id);
  $(`.fila[data-ver="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: quieto.matches ? 'auto' : 'smooth' });
  let el = misma && $('.tarjeta:not(.se-va)');
  if (!el) { quitaTarjeta(); el = tarjeta(s); escena.caja.append(el); }
  if (!s.rect) return escena.general(viajando);
  const p = escena.ve(s, { ancho: el.offsetWidth, alto: el.offsetHeight }, viajando);
  // Sale desde la señal hacia su sitio: se ve de qué está hablando.
  const dx = escena.x + (s.rect.x + s.rect.width / 2) * escena.k - p.x - el.offsetWidth / 2, dy = escena.y + (s.rect.y + s.rect.height / 2) * escena.k - p.y - el.offsetHeight / 2, lejos = Math.hypot(dx, dy) || 1;
  el.style.setProperty('--ox', `${(dx / lejos) * 44}px`);
  el.style.setProperty('--oy', `${(dy / lejos) * 44}px`);
  el.style.left = `${p.x}px`;
  el.style.top = `${p.y}px`;
  if (!misma) di(`${s.n}. ${s.nombre}`);
}

function pasa(paso) {
  const i = senales.findIndex((s) => s.id === elegida), conFoco = document.activeElement?.closest('.tarjeta') && document.activeElement.dataset.a;
  elige(senales[i < 0 ? (paso > 0 ? 0 : senales.length - 1) : (i + paso + senales.length) % senales.length].id);
  if (conFoco) $(`.tarjeta:not(.se-va) [data-a="${conFoco}"]`)?.focus({ preventScroll: true });
}

function entera() {
  elegida = null;
  quitaTarjeta();
  for (const f of $$('.fila')) f.setAttribute('aria-pressed', 'false');
  escena?.general();
}

function cuenta(el, hasta, dura = 500) {
  const desde = Number(el.textContent), t0 = performance.now();
  if (quieto.matches || desde === hasta) { el.textContent = hasta; return; }
  const paso = (ahora) => {
    const p = Math.min(1, (ahora - t0) / dura);
    el.textContent = Math.round(desde + (hasta - desde) * (1 - (1 - p) ** 3));
    if (p < 1 && el.isConnected) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

async function descarta() {
  const id = elegida, de = analisis;
  try {
    const r = await pide('/api/descartar', { id: de.id, senalId: id });
    if (analisis !== de) return;
    Object.assign(de, r);
  } catch (e) { di(fallo(e.message, t)); return; }
  const no = fuera().has(id);
  $(`.fila[data-ver="${CSS.escape(id)}"]`)?.classList.toggle('fuera', no);
  escena?.apaga(fuera());
  const b = $('.tarjeta:not(.se-va) [data-a="descarta"]');
  if (b) b.textContent = no ? t.contar : t.noContar;
  $('.hoja h1').textContent = veredicto();
  cuenta($('.nota output'), de.puntuacion.global);
  $('.cuanto .escala').style.setProperty('--v', de.puntuacion.global);
  di(`${veredicto()} ${de.puntuacion.global} %`);
}

/* ---------- Órdenes ---------- */

const ORDENES = {
  inicio() { corta(); analisis = null; inicio(); },
  cancela() { corta(); inicio(); },
  otra() { mira(analisis.ejemplo ? { ejemplo: analisis.ejemplo } : { url: analisis.url }); },
  entera, descarta,
  anterior() { pasa(-1); },
  siguiente() { pasa(1); },
  vuelve() { elige(elegida); },
};

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { a, ver, demo, abrir, salto, lang: idioma } = b.dataset;
  if (a) ORDENES[a]?.();
  else if (salto) elige(salto);
  else if (ver && b.classList.contains('fila')) (elegida === ver ? entera() : elige(ver));
  else if (demo) mira({ ejemplo: demo });
  else if (abrir) {
    const web = $('img', b);
    if (web) web.style.viewTransitionName = 'web';
    try { ensena(await pide(`/api/analisis/${encodeURIComponent(abrir)}`)); } catch (err) { error = fallo(err.message, t); inicio(); }
  } else if (idioma && idioma !== lang) {
    lang = idioma; t = TEXTOS[lang];
    localStorage.setItem('notbyhand_lang', lang);
    document.documentElement.lang = lang;
    error = '';
    if (vista === 'inicio') inicio(); else if (analisis) ensena(analisis);
  }
});

addEventListener('keydown', (e) => {
  if (vista !== 'resultado' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape' && elegida) { const f = $(`.fila[data-ver="${CSS.escape(elegida)}"]`); entera(); f?.focus(); }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && senales.length) {
    e.preventDefault();
    pasa(e.key === 'ArrowDown' ? 1 : -1);
    $(`.fila[data-ver="${CSS.escape(elegida)}"]`)?.focus({ preventScroll: true });
  }
});

document.documentElement.lang = lang;
inicio();
