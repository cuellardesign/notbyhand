import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { analizarUrl } from './motor/analizar.mjs';
import { buscarNavegador, normalizarUrl } from './motor/navegador.mjs';
import { calcularPuntuacion } from './motor/puntuacion.mjs';
import { generarInformeHtml } from './motor/informe.mjs';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(RAIZ, 'app');
const FIXTURES_DIR = path.join(RAIZ, 'tests', 'fixtures');
const PUERTO = Number(process.env.PUERTO || process.env.PORT || 4872);
const MAX_GUARDADOS = 25;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const analisisGuardados = new Map();
const enMarcha = new Map(); // clave de la ventana → { pasos, captura, cancelado }

function guardarAnalisis(item) {
  analisisGuardados.set(item.id, item);
  while (analisisGuardados.size > MAX_GUARDADOS) {
    const masViejo = analisisGuardados.keys().next().value;
    analisisGuardados.delete(masViejo);
  }
}

function esOrigenLocalValido(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const u = new URL(origin);
    return u.hostname === '127.0.0.1' || u.hostname === 'localhost';
  } catch {
    return false;
  }
}

function enviarJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 512_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function enviarFoto(res, base64) {
  if (!base64) return enviarJson(res, 404, { error: 'No encontrado' });
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' });
  res.end(Buffer.from(base64, 'base64'));
}

/** Lo que necesita la ventana: las fotos pesan mucho y se piden aparte. */
function paraVentana({ capturaHero, capturaEntera, senales, ...resto }) {
  return { ...resto, entera: Boolean(capturaEntera), senales: senales.map(({ recorte, ...s }) => s) };
}

function servirArchivo(res, rutaArchivo) {
  if (!fs.existsSync(rutaArchivo) || fs.statSync(rutaArchivo).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(rutaArchivo).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(rutaArchivo).pipe(res);
}

export function crearServidor() {
  return http.createServer(async (req, res) => {
    if (req.method === 'POST' && !esOrigenLocalValido(req)) {
      return enviarJson(res, 403, { error: 'Origen no permitido / Forbidden origin' });
    }

    try {
      let urlObj;
      let pathname;
      try {
        urlObj = new URL(req.url, `http://127.0.0.1:${PUERTO}`);
        pathname = decodeURIComponent(urlObj.pathname);
      } catch {
        return enviarJson(res, 400, { error: 'URL mal formada / Malformed URL' });
      }

      if (req.method === 'GET' && pathname === '/api/estado') {
        return enviarJson(res, 200, {
          ok: true,
          app: 'notbyhand',
          navegador: Boolean(buscarNavegador()),
        });
      }

      if (req.method === 'GET' && pathname === '/api/historial') {
        const lista = Array.from(analisisGuardados.values())
          .reverse()
          .map((a) => ({
            id: a.id,
            host: a.host,
            url: a.url,
            fecha: a.fecha,
            global: a.puntuacion.global,
            nivel: a.puntuacion.veredicto.nivel,
          }));
        return enviarJson(res, 200, { lista });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/analisis/')) {
        const id = pathname.slice('/api/analisis/'.length);
        const item = analisisGuardados.get(id);
        if (!item) return enviarJson(res, 404, { error: 'No encontrado' });
        return enviarJson(res, 200, paraVentana(item));
      }

      if (req.method === 'GET' && pathname.startsWith('/api/foto/')) {
        const [id, cual] = pathname.slice('/api/foto/'.length).split('/');
        const item = analisisGuardados.get(id);
        return enviarFoto(res, cual === 'entera' ? item?.capturaEntera || item?.capturaHero : item?.capturaHero);
      }

      if (req.method === 'GET' && pathname.startsWith('/api/progreso/')) {
        const [clave, foto] = pathname.slice('/api/progreso/'.length).split('/');
        const marcha = enMarcha.get(clave);
        if (foto) return enviarFoto(res, foto === 'foto' ? marcha?.captura : marcha?.trozos[Number(foto)]?.src);
        return enviarJson(res, 200, { paso: marcha?.paso || null, foto: Boolean(marcha?.captura), alto: marcha?.alto || 0, trozos: marcha?.trozos.map((t) => t.y) || [], senales: urlObj.searchParams.has('senales') ? marcha?.senales : undefined });
      }

      if (req.method === 'POST' && pathname === '/api/analizar') {
        const body = await leerCuerpo(req);
        let objetivo = '';
        if (body.ejemplo === 'ia') {
          objetivo = `http://127.0.0.1:${PUERTO}/ejemplos/ai-slop/index.html`;
        } else if (body.ejemplo === 'humana') {
          objetivo = `http://127.0.0.1:${PUERTO}/ejemplos/handcrafted/index.html`;
        } else {
          if (!body.url) return enviarJson(res, 400, { error: 'Falta la URL / Missing URL' });
          const norm = normalizarUrl(body.url, { permitirLocal: true });
          if (/^https?:\/\/169\.254\./i.test(norm)) {
            return enviarJson(res, 400, { error: 'Dirección no permitida' });
          }
          objetivo = norm;
        }

        const clave = String(body.clave || '').slice(0, 40);
        const marcha = { paso: null, captura: null, trozos: [], alto: 0, senales: null, cancelado: false };
        if (clave) enMarcha.set(clave, marcha);
        res.on('close', () => { if (!res.writableEnded) marcha.cancelado = true; });
        let resultado;
        try {
          resultado = await analizarUrl(objetivo, {
            onPaso(paso, captura, trozo) {
              if (marcha.cancelado) throw new Error('Cancelado');
              marcha.paso = paso;
              if (captura) marcha.captura = captura;
              if (trozo) { marcha.trozos.push(trozo); marcha.alto = trozo.alto; marcha.senales ||= trozo.senales.map(({ recorte, ...s }) => ({ ...s, rect: s.rect && { ...s.rect } })); }
            },
          });
        } finally {
          setTimeout(() => enMarcha.delete(clave), 15_000).unref(); // la ventana aún puede estar pidiendo los últimos trozos
        }
        if (marcha.cancelado) return;
        if (body.ejemplo) resultado.ejemplo = body.ejemplo;
        if (body.ejemplo === 'ia') resultado.host = 'demo-ai-slop.local';
        if (body.ejemplo === 'humana') resultado.host = 'demo-handcrafted.local';
        guardarAnalisis(resultado);
        return enviarJson(res, 200, paraVentana(resultado));
      }

      if (req.method === 'POST' && pathname === '/api/descartar') {
        const { id, senalId } = await leerCuerpo(req);
        const item = analisisGuardados.get(id);
        if (!item) return enviarJson(res, 404, { error: 'Análisis no encontrado' });
        if (item.puntuacion?.noAnalizable) {
          return enviarJson(res, 200, { descartadas: item.descartadas, puntuacion: item.puntuacion });
        }
        const set = new Set(item.descartadas || []);
        if (set.has(senalId)) set.delete(senalId);
        else set.add(senalId);
        item.descartadas = Array.from(set);
        item.puntuacion = calcularPuntuacion(item.senales, item.signosHumanos, item.descartadas);
        return enviarJson(res, 200, { descartadas: item.descartadas, puntuacion: item.puntuacion });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/informe/')) {
        const id = pathname.slice('/api/informe/'.length);
        const lang = urlObj.searchParams.get('lang') === 'en' ? 'en' : 'es';
        const item = analisisGuardados.get(id);
        if (!item) return enviarJson(res, 404, { error: 'No encontrado' });
        const html = generarInformeHtml(item, lang);
        const nombreArchivo = `notbyhand-${item.host.replace(/[^a-z0-9.-]/gi, '_')}.html`;
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': `${urlObj.searchParams.has('ver') ? 'inline' : 'attachment'}; filename="${nombreArchivo}"`,
        });
        res.end(html);
        return;
      }

      if (req.method === 'GET' && pathname.startsWith('/ejemplos/')) {
        const rel = pathname.slice('/ejemplos/'.length);
        const destino = path.resolve(FIXTURES_DIR, rel);
        if (!destino.startsWith(FIXTURES_DIR + path.sep) && destino !== FIXTURES_DIR) {
          res.writeHead(403);
          return res.end('Forbidden');
        }
        return servirArchivo(res, destino);
      }

      const relApp = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const destinoApp = path.resolve(APP_DIR, relApp);
      if (!destinoApp.startsWith(APP_DIR + path.sep) && destinoApp !== APP_DIR) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      return servirArchivo(res, destinoApp);
    } catch (err) {
      return enviarJson(res, 500, { error: err?.message || 'Error interno' });
    }
  });
}

function abrirNavegador(url) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = crearServidor();
  srv.listen(PUERTO, '127.0.0.1', () => {
    const dir = `http://127.0.0.1:${PUERTO}/`;
    console.log(`NotByHand listo en ${dir}`);
    if (!process.env.SIN_NAVEGADOR) abrirNavegador(dir);
  });
}
