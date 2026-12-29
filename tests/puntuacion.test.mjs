import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularPuntuacion, veredictoDe } from '../motor/puntuacion.mjs';
import { esFuenteDefaultIA, limpiarNombreFuente } from '../motor/fuentes.mjs';
import { detectarCodigo } from '../motor/senales/codigo.mjs';

test('sin señales devuelve 0% y veredicto «No se han visto señales de IA»', () => {
  const res = calcularPuntuacion([], []);
  assert.equal(res.global, 0);
  assert.equal(res.veredicto.nivel, 'humana');
  assert.match(res.veredicto.es, /No se han visto señales de IA/);
});

test('la puntuación nunca llega al 100% (tope 98%)', () => {
  const muchas = Array.from({ length: 15 }, (_, i) => ({
    id: `s-${i}`,
    area: 'paleta',
    peso: 20,
    gravedad: 'alta',
  }));
  const res = calcularPuntuacion(muchas, []);
  assert.ok(res.global <= 98, `Se esperaba <= 98 y salió ${res.global}`);
  assert.equal(res.veredicto.nivel, 'ia');
});

test('descartar señales recalcula la nota a la baja', () => {
  const senales = [
    { id: 'a', area: 'paleta', peso: 18, gravedad: 'alta' },
    { id: 'b', area: 'texto', peso: 16, gravedad: 'alta' },
  ];
  const antes = calcularPuntuacion(senales, []);
  const despues = calcularPuntuacion(senales, [], ['a', 'b']);
  assert.ok(antes.global > 30);
  assert.equal(despues.global, 0);
  assert.equal(despues.totalActivas, 0);
});

test('las contra-señales de oficio humano reducen el índice IA salvo huella directa', () => {
  const senales = [{ id: 't1', area: 'tipografia', peso: 8, gravedad: 'baja' }];
  const sinHumano = calcularPuntuacion(senales, []);
  const conHumano = calcularPuntuacion(senales, [{ id: 'oficio-datos-reales', credito: 8 }]);
  assert.ok(sinHumano.global > 0);
  assert.equal(conHumano.global, 0);
});

test('bandas de veredicto coherentes', () => {
  assert.equal(veredictoDe(null).nivel, 'no-analizable');
  assert.equal(veredictoDe(12).nivel, 'humana');
  assert.equal(veredictoDe(35).nivel, 'casi-humana');
  assert.equal(veredictoDe(58).nivel, 'mezcla');
  assert.equal(veredictoDe(84).nivel, 'ia');
});

test('limpiarNombreFuente diferencia Inter Variable (default IA) de Inter Tight Variable', () => {
  assert.equal(limpiarNombreFuente('Inter Variable'), 'inter');
  assert.equal(esFuenteDefaultIA('Inter Variable'), true);
  assert.equal(limpiarNombreFuente('Inter Tight Variable'), 'inter tight');
  assert.equal(esFuenteDefaultIA('Inter Tight Variable'), false);
});

test('huella de generador no marca falsamente el propio dominio comercial de Lovable', () => {
  const propio = detectarCodigo({
    hostname: 'lovable.dev',
    rawHtml: '<a href="https://lovable.dev">Lovable</a>',
    favicon: '/icon.svg',
    puntosPulso: [],
  });
  assert.equal(propio.some((s) => s.id === 'huella-generador-ia'), false);

  const ajeno = detectarCodigo({
    hostname: 'mi-startup-ia.com',
    rawHtml: '<div data-lov-id="src/App.tsx:12:4">Hola</div>',
    favicon: '/icon.svg',
    puntosPulso: [],
  });
  assert.equal(ajeno.some((s) => s.id === 'huella-generador-ia'), true);
});
