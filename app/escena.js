// La web analizada: una sola foto que se mueve como una cámara, con las señales marcadas a lápiz.
import { $, $$, esc, quieto, trazo } from './util.js';

const ANCHO = 1440;
const TOPE = 1.35; // más cerca, la foto se ve borrosa
const AIRE = 28;
const HOLGURA = 12;

export class Escena {
  constructor(caja, { alPulsar, alAlejarse }) {
    Object.assign(this, { caja, alPulsar, alAlejarse, x: 0, y: 0, k: 1, elegida: null, senales: [], alto: 900 });
    this.plano = $('.plano', caja);
    this.foto = $('img', this.plano);
    caja.addEventListener('wheel', (e) => { e.preventDefault(); this.mueve(-e.deltaX, -e.deltaY); }, { passive: false });
    caja.addEventListener('pointerdown', (e) => this.agarra(e));
    this.plano.addEventListener('click', (e) => { const m = e.target.closest('[data-ver]'); if (m) alPulsar(m.dataset.ver); });
    this.medidor = new ResizeObserver(() => this.recoloca(false));
    this.medidor.observe(caja);
  }

  cierra() { this.medidor.disconnect(); }

  async pon(src) {
    if (this.src === src) return;
    this.src = src;
    const nueva = new Image();
    nueva.src = src;
    await nueva.decode().catch(() => {});
    if (this.src !== src) return;
    nueva.alt = '';
    nueva.draggable = false;
    // La anterior se queda encima y se va fundiendo: nunca hay un corte.
    const vieja = this.foto;
    vieja.before(nueva);
    this.foto = nueva;
    vieja.classList.add('sale');
    setTimeout(() => { vieja.remove(); for (const x of $$('.trozo', this.plano)) x.remove(); }, 550);
    this.alto = nueva.naturalHeight || 900;
    this.plano.style.height = `${this.alto}px`;
    this.caja.classList.add('con-foto');
    this.recoloca(false);
  }

  /** Un trozo recién visto de la página: se coloca en su sitio y la cámara baja hacia él. */
  async trozo(src, y, alto) {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {});
    img.alt = ''; img.className = 'trozo'; img.style.top = `${y}px`;
    if (!this.caja.isConnected) return;
    $('.velos', this.plano).before(img);
    this.total = alto;
    this.alto = Math.max(this.alto, y + 900);
    this.plano.style.height = `${this.alto}px`;
    this.destino = this.alta(this.caja.clientHeight - (y + 900) * this.k);
    if (!this.bajando) this.baja();
  }

  /** Sigue al último trozo con suavidad, sin arrancar y parar en cada uno. */
  baja() {
    let antes = performance.now();
    this.bajando = new Promise((llega) => {
      const paso = (ahora) => {
        const dt = Math.min(50, ahora - antes); antes = ahora;
        this.y += (this.destino - this.y) * (quieto.matches ? 1 : 1 - Math.exp(-dt / 260));
        const cerca = Math.abs(this.destino - this.y) < 3;
        this.coloca(false);
        this.descubre();
        if (this.caja.isConnected && !cerca) requestAnimationFrame(paso); else { this.bajando = null; llega(); }
      };
      requestAnimationFrame(paso);
    });
  }

  async llega() { while (this.bajando) await this.bajando; }

  /** Vuelve arriba del todo. */
  sube() { this.y = 0; this.general(!quieto.matches); }

  /** Los números, al margen de lo que señalan para no taparlo. Si dos caen en el mismo sitio, uno debajo de otro. */
  marca(senales, alPasar, alHallar) {
    this.senales = senales;
    this.alHallar = alHallar;
    const alto = Math.max(this.alto, this.total || 0);
    const k = this.kGeneral(), lado = 40 / k, puestos = [];
    this.puntos = senales.map((s) => {
      let x = Math.max(lado * 0.6, s.rect.x - 26 / k);
      const bajo = s.rect.height * k < 70; // junto a algo bajito se ponen hacia el margen: debajo taparían lo siguiente
      let y = Math.max(lado * 0.6, Math.min(alto - lado, s.rect.y + 17 / k));
      while (puestos.some((p) => Math.abs(p.x - x) < lado && Math.abs(p.y - y) < lado * 0.9)) { if (bajo && x > lado * 1.6) x -= lado; else y += lado; }
      const p = { x, y };
      puestos.push(p);
      return p;
    });
    $('.marcas', this.plano).innerHTML = senales.map((s, i) => `<button class="marca${alPasar ? ' espera' : ''}" data-ver="${s.id}" style="left:${this.puntos[i].x}px;top:${this.puntos[i].y}px" aria-label="${s.n}. ${esc(s.nombre)}"><b>${s.n}</b><span>${esc(s.nombre)}</span></button>`).join('');
    this.caja.classList.toggle('quietas', !alPasar);
    if (alPasar) this.descubre(); else this.carril();
  }

  /** Clava los números por los que ya ha pasado la cámara. */
  descubre() {
    const hasta = (this.caja.clientHeight * 0.8 - this.y) / this.k, fin = this.alto >= (this.total || 0) && this.y - (this.caja.clientHeight - this.alto * this.k) < 4;
    for (const m of $$('.marca.espera', this.plano)) if (fin || parseFloat(m.style.top) < hasta) { m.classList.remove('espera'); this.alHallar?.(); }
  }

  apaga(ids) { for (const m of $$('.marca', this.plano)) m.classList.toggle('fuera', ids.has(m.dataset.ver)); }

  kGeneral() { return Math.min(1, (this.caja.clientWidth || ANCHO) / ANCHO); }

  // Una web más corta que el hueco va pegada arriba, como en un navegador; una más estrecha, centrada.
  alta(p) { const H = this.caja.clientHeight, tam = this.alto * this.k; return tam <= H ? 0 : this.dentro(p, H, tam); }

  tira(hueco, tam) { return tam <= hueco ? [(hueco - tam) / 2, (hueco - tam) / 2] : [hueco - tam, 0]; }

  dentro(p, hueco, tam) { const [a, b] = this.tira(hueco, tam); return Math.max(a, Math.min(b, p)); }

  /** La web entera, a lo ancho. */
  general(viajando = true) {
    const antes = this.elegida, k = this.kGeneral(), H = this.caja.clientHeight;
    const centro = (H / 2 - this.y) / this.k;
    this.elegida = null;
    this.quitaVelo();
    this.k = k;
    this.x = this.dentro(0, this.caja.clientWidth, ANCHO * k);
    this.y = this.alta(antes ? H / 2 - centro * k : this.y);
    this.caja.classList.remove('cerca', 'movida');
    this.coloca(viajando);
  }

  /** Va a una señal y devuelve dónde cabe la explicación sin taparla. */
  ve(senal, tarjeta, viajando = true) {
    const W = this.caja.clientWidth, H = this.caja.clientHeight, m = tarjeta.ancho, n = tarjeta.alto;
    const r = { x: senal.rect.x - HOLGURA, y: senal.rect.y - HOLGURA, w: senal.rect.width + HOLGURA * 2, h: senal.rect.height + HOLGURA * 2 };
    const opciones = ['derecha', 'izquierda', 'abajo', 'arriba'].flatMap((lado) => {
      const alLado = lado === 'derecha' || lado === 'izquierda';
      const area = { w: alLado ? W - m - AIRE * 3 : W - AIRE * 2, h: alLado ? H - AIRE * 2 : H - n - AIRE * 3 };
      area.x = lado === 'izquierda' ? m + AIRE * 2 : AIRE;
      area.y = lado === 'arriba' ? n + AIRE * 2 : AIRE;
      const k = Math.min(TOPE, area.w / r.w, area.h / r.h);
      const x = area.x + area.w / 2 - (r.x + r.w / 2) * k, y = area.y + area.h / 2 - (r.y + r.h / 2) * k;
      return [true, false].map((sujeta) => {
        const o = { k, x: sujeta ? this.dentro(x, W, ANCHO * k) : x, y: sujeta ? this.dentro(y, H, this.alto * k) : y };
        const c = { x: r.x * k + o.x, y: r.y * k + o.y, w: r.w * k, h: r.h * k };
        const entre = (v, max) => Math.max(AIRE, Math.min(max, v));
        o.tx = lado === 'derecha' ? c.x + c.w + AIRE : lado === 'izquierda' ? c.x - m - AIRE : entre(c.x, W - m - AIRE);
        o.ty = lado === 'abajo' ? c.y + c.h + AIRE : lado === 'arriba' ? c.y - n - AIRE : entre(c.y, H - n - AIRE);
        const cabe = o.tx >= AIRE - 1 && o.ty >= AIRE - 1 && o.tx + m <= W - AIRE + 1 && o.ty + n <= H - AIRE + 1 && c.x >= 4 && c.y >= 4 && c.x + c.w <= W - 4 && c.y + c.h <= H - 4;
        o.valor = cabe ? k * (sujeta ? 1 : 0.8) * (lado === 'derecha' ? 1.05 : 1) : -1;
        return o;
      });
    });
    const o = opciones.reduce((a, b) => (b.valor > a.valor ? b : a));
    Object.assign(this, { k: o.k, x: o.x, y: o.y, elegida: senal, tarjeta });
    this.sitio = { x: o.x, y: o.y };
    this.pintaVelo(r, senal.n);
    this.caja.classList.add('cerca');
    this.caja.classList.remove('movida');
    this.coloca(viajando);
    return { x: Math.round(o.tx), y: Math.round(o.ty) };
  }

  quitaVelo() { for (const v of $$('.velo:not(.se-va)', this.plano)) { v.classList.add('se-va'); setTimeout(() => v.remove(), 260); } }

  pintaVelo(r, semilla) {
    this.quitaVelo();
    const u = 1 / this.k, q = 10 * u, hueco = `M${r.x + q} ${r.y}h${r.w - 2 * q}q${q} 0 ${q} ${q}v${r.h - 2 * q}q0 ${q} ${-q} ${q}h${-(r.w - 2 * q)}q${-q} 0 ${-q} ${-q}v${-(r.h - 2 * q)}q0 ${-q} ${q} ${-q}z`;
    const fuera = 5 * u, borde = trazo({ x: r.x - fuera, y: r.y - fuera, w: r.w + fuera * 2, h: r.h + fuera * 2 }, u, semilla);
    $('.velos', this.plano).insertAdjacentHTML('beforeend', `<svg class="velo" viewBox="0 0 ${ANCHO} ${this.alto}" aria-hidden="true"><path class="sombra" fill-rule="evenodd" d="M0 0H${ANCHO}V${this.alto}H0z${hueco}"/><path class="lapiz" pathLength="1" d="${borde}"/></svg>`);
  }

  coloca(viajando) {
    this.plano.classList.toggle('viaja', viajando);
    this.plano.style.setProperty('--k', this.k);
    this.plano.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) scale(${this.k})`;
    if (this.sitio) { this.caja.style.setProperty('--dx', `${this.x - this.sitio.x}px`); this.caja.style.setProperty('--dy', `${this.y - this.sitio.y}px`); }
    const alto = this.alto * this.k, H = this.caja.clientHeight;
    this.caja.style.setProperty('--desde', Math.max(0, Math.min(1, -this.y / alto)));
    this.caja.style.setProperty('--parte', Math.min(1, H / alto));
    this.caja.classList.toggle('larga', this.alto * this.kGeneral() > H * 1.15);
  }

  mueve(dx, dy) {
    const W = this.caja.clientWidth, H = this.caja.clientHeight;
    // Junto a una señal del borde la cámara puede estar fuera del papel: solo se permite volver hacia dentro.
    const limita = (p, d, hueco, tam) => { const [a, b] = this.tira(hueco, tam); return Math.max(Math.min(a, p), Math.min(Math.max(b, p), p + d)); };
    this.x = limita(this.x, dx, W, ANCHO * this.k);
    this.y = limita(this.y, dy, H, this.alto * this.k);
    this.coloca(false);
    if (this.elegida) this.caja.classList.toggle('movida', Math.hypot(this.x - this.sitio.x, this.y - this.sitio.y) > 90);
    this.alAlejarse?.();
  }

  recoloca(viajando) {
    if (!this.caja.clientWidth) return;
    if (this.elegida) this.alPulsar(this.elegida.id, viajando); else this.general(viajando);
  }

  carril() {
    $('.carril', this.caja).innerHTML = `<i></i>${this.senales.map((s) => `<button tabindex="-1" aria-hidden="true" data-salto="${s.id}" style="top:${((s.rect.y / this.alto) * 100).toFixed(2)}%"></button>`).join('')}`;
  }

  agarra(e) {
    if (e.button || e.target.closest('button, .tarjeta')) return;
    let { clientX: x, clientY: y } = e;
    const mueve = (ev) => { this.mueve(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
    const suelta = () => { this.caja.classList.remove('agarrada'); removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); };
    this.caja.classList.add('agarrada');
    addEventListener('pointermove', mueve);
    addEventListener('pointerup', suelta);
    addEventListener('pointercancel', suelta);
  }
}
