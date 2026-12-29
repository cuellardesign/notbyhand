#!/usr/bin/env node
import fs from 'node:fs';
import { analizarUrl } from './motor/analizar.mjs';
import { generarInformeHtml } from './motor/informe.mjs';

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith('-'));
const lang = args.includes('--en') || args.includes('--lang=en') ? 'en' : 'es';
const asJson = args.includes('--json');
const htmlIdx = args.indexOf('--html');
const htmlOut = htmlIdx !== -1 ? args[htmlIdx + 1] : null;

if (!url || args.includes('--help') || args.includes('-h')) {
  console.log(`NotByHand — Checks if a website looks made by AI or by hand.

Usage:
  node cli.mjs <url> [--en | --es] [--json] [--html report.html]

Examples:
  node cli.mjs https://example.com
  node cli.mjs https://example.com --en --html report.html`);
  process.exit(url ? 0 : 1);
}

const es = lang === 'es';
const pasos = {
  abriendo: es ? 'Abriendo navegador...' : 'Opening browser...',
  capturando: es ? 'Capturando portada...' : 'Capturing hero...',
  leyendo: es ? 'Leyendo estilos, composición y textos...' : 'Reading styles, layout and copy...',
  analizando: es ? 'Evaluando señales de IA...' : 'Evaluating AI signals...',
  recortando: es ? 'Recortando evidencias...' : 'Cropping visual evidence...',
};

try {
  const res = await analizarUrl(url, {
    recortarEvidencias: Boolean(htmlOut),
    onPaso: (p) => {
      if (!asJson && pasos[p]) process.stderr.write(`  ${pasos[p]}\n`);
    },
  });

  if (htmlOut) {
    fs.writeFileSync(htmlOut, generarInformeHtml(res, lang), 'utf8');
  }

  if (asJson) {
    const { capturaHero, capturaEntera, ...sinHero } = res;
    console.log(JSON.stringify(sinHero, null, 2));
    process.exit(0);
  }

  const p = res.puntuacion;
  const notaTxt = p.global === null ? '—' : `${p.global}%`;
  console.log('');
  console.log(`  NotByHand — ${res.host}`);
  console.log(`  ${'='.repeat(48)}`);
  console.log(`  ${es ? 'Índice IA' : 'AI Index'}: ${notaTxt}  —  ${es ? p.veredicto.es : p.veredicto.en}`);
  console.log(`  ${es ? p.veredicto.subEs : p.veredicto.subEn}`);
  console.log('');

  if (!p.noAnalizable) {
    for (const area of p.porArea) {
      const barLen = Math.round(area.nota / 5);
      const bar = '#'.repeat(barLen).padEnd(20, '.');
      console.log(`  ${area.nombre[lang].padEnd(18)} [${bar}] ${String(area.nota).padStart(2)}% (${area.cantidad})`);
    }
  }

  if (res.senales.length > 0) {
    console.log('');
    console.log(es ? '  Señales detectadas:' : '  Detected signals:');
    for (const s of res.senales) {
      console.log(`  - [${s.area}] ${s.titulo[lang]}`);
      console.log(`    ${es ? 'Qué se ve' : 'Seen'}: ${s.quePasa[lang]}`);
      console.log(`    ${es ? 'Cómo cambiarlo' : 'Fix'}: ${s.comoArreglar[lang]}`);
    }
  }

  if (res.signosHumanos.length > 0) {
    console.log('');
    console.log(es ? '  Oficio humano detectado:' : '  Human craft detected:');
    for (const h of res.signosHumanos) {
      console.log(`  + ${h.titulo[lang]}`);
    }
  }

  if (htmlOut) {
    console.log('');
    console.log(`  ${es ? 'Informe guardado en' : 'Report saved to'}: ${htmlOut}`);
  }
  console.log('');
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
