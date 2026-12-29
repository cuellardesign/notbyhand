export const $ = (sel, base = document) => base.querySelector(sel);
export const $$ = (sel, base = document) => [...base.querySelectorAll(sel)];
export const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const SIGNOS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Todo lo que viene de la web analizada pasa por aquí antes de pintarse. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => SIGNOS[c]);

export async function pide(ruta, cuerpo, señal) {
  let r;
  try {
    r = await fetch(ruta, cuerpo && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: señal });
  } catch (e) {
    throw e.name === 'AbortError' ? e : new Error('APAGADO');
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || 'Error');
  return datos;
}

/** Cambia de pantalla haciendo que la web viaje a su sitio nuevo. */
export async function cambia(hacer) {
  if (!document.startViewTransition || quieto.matches || document.hidden) return hacer();
  const t = document.startViewTransition(hacer);
  t.ready.catch(() => {});
  await t.updateCallbackDone;
}

export { trazo } from './trazo.js';
