import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analizarUrl } from '../motor/analizar.mjs';
import { buscarNavegador } from '../motor/navegador.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.dirname(DIR);

function iniciarServidorFixtures() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const clean = req.url.split('?')[0];
      if (clean === '/no-existe-404') {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<h1>404 Not Found</h1>');
      }
      const base = clean.startsWith('/fuentes/')
        ? path.join(RAIZ, 'app', clean)
        : path.join(DIR, 'fixtures', clean);
      if (!fs.existsSync(base) || fs.statSync(base).isDirectory()) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(base);
      const mime = ext === '.woff2' ? 'font/woff2' : 'text/html; charset=utf-8';
      res.writeHead(200, { 'Content-Type': mime });
      fs.createReadStream(base).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      resolve({ srv, base: `http://127.0.0.1:${port}` });
    });
  });
}

test('navegador real: detecta ai-slop (>= 70%), sin señales en handcrafted (<= 20%) y sin nota en 404', async (t) => {
  if (!buscarNavegador()) {
    t.skip('No hay Chrome/Edge instalado en este entorno');
    return;
  }

  const { srv, base } = await iniciarServidorFixtures();
  try {
    const ia = await analizarUrl(`${base}/ai-slop/index.html`, { recortarEvidencias: true });
    assert.ok(ia.puntuacion.global >= 70, `ai-slop debería dar >= 70% y dio ${ia.puntuacion.global}%`);
    assert.equal(ia.puntuacion.veredicto.nivel, 'ia');
    assert.ok(ia.senales.some((s) => s.area === 'paleta'));
    assert.ok(ia.senales.some((s) => s.area === 'composicion'));
    assert.ok(ia.senales.some((s) => s.area === 'texto'));
    assert.ok(ia.senales.some((s) => s.area === 'codigo'));
    assert.ok(ia.senales.some((s) => s.recorte), 'Debería recortar al menos una evidencia visual');

    const humana = await analizarUrl(`${base}/handcrafted/index.html`, { recortarEvidencias: false });
    assert.ok(humana.puntuacion.global <= 20, `handcrafted debería dar <= 20% y dio ${humana.puntuacion.global}%`);
    assert.equal(humana.puntuacion.veredicto.nivel, 'humana');
    assert.match(humana.puntuacion.veredicto.es, /No se han visto señales de IA/);
    assert.ok(humana.signosHumanos.some((h) => h.id === 'oficio-datos-reales'), 'Debería detectar dirección y teléfono reales');

    const err404 = await analizarUrl(`${base}/no-existe-404`, { recortarEvidencias: false });
    assert.equal(err404.puntuacion.global, null);
    assert.equal(err404.puntuacion.noAnalizable, true);
    assert.match(err404.puntuacion.veredicto.es, /No se ha podido analizar/);
  } finally {
    srv.close();
  }
});
