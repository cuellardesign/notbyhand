// Limpieza unificada de nombres de tipografías (Next.js __Inter_a1b2c3, sufijos Variable/Fallback, pesos, etc.)

export const FUENTES_IA_DEFAULT = new Set([
  'inter',
  'space grotesk',
  'plus jakarta sans',
  'geist',
  'geist sans',
  'outfit',
]);

export const FUENTES_SISTEMA = new Set([
  'sans-serif',
  'serif',
  'monospace',
  'system-ui',
  '-apple-system',
  'blinkmacsystemfont',
  'segoe ui',
  'arial',
  'roboto',
  'helvetica',
  'helvetica neue',
  'ui-sans-serif',
  'ui-monospace',
  'ui-serif',
]);

export function limpiarNombreFuente(raw) {
  let s = String(raw || '')
    .replace(/['"]/g, '')
    .trim();
  if (!s) return '';

  // Quitar prefijos __ de next/font y hashes hexadecimales finales tipo _a1b2c3
  s = s.replace(/^_+/, '');
  s = s.replace(/_fallback_[0-9a-f]{4,12}$/i, '');
  s = s.replace(/_[0-9a-f]{5,12}$/i, '');
  // Caso de hash de 6 chars hex o alfanumérico corto tras guion bajo en next/font (ej. __Inter_a1b2c3)
  s = s.replace(/_(?=[0-9a-f]*\d)[0-9a-f]{4,10}$/i, '');
  s = s.replace(/_fallback$/i, '');

  s = s.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  // Preservar "inter tight" antes de limpiar sufijos genéricos
  const esInterTight = /^inter tight\b/.test(s);
  s = s
    .replace(/\b(\d+pt|variable|var|fallback|regular|medium|semibold|bold|light|display)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (esInterTight && s === 'inter') return 'inter tight';
  return s;
}

export function esFuenteDefaultIA(raw) {
  const limpia = limpiarNombreFuente(raw);
  return FUENTES_IA_DEFAULT.has(limpia);
}

export function esFuenteSistema(raw) {
  const limpia = limpiarNombreFuente(raw);
  return !limpia || FUENTES_SISTEMA.has(limpia);
}
