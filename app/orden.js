const ORDEN = { prueba: 0, indicio: 1, escrito: 2 };
const dentro = (s) => Boolean(s.rect) && s.rect.width >= 8 && s.rect.height >= 8 && s.rect.y < 13900;

/** Reparte las señales y les pone número. Lo usan la ventana y el informe, para que el 5 sea el mismo 5 en los dos. */
export function ordena(senales) {
  let n = 0;
  return senales
    .map((s) => ({ ...s, tipo: s.id === 'huella-generador-ia' ? 'prueba' : dentro(s) ? 'indicio' : 'escrito', rect: dentro(s) ? s.rect : null }))
    .sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo] || (a.rect && b.rect ? a.rect.y - b.rect.y || a.rect.x - b.rect.x : b.peso - a.peso))
    .map((s) => ({ ...s, n: s.rect ? ++n : null }));
}
