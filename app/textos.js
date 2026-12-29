export const TEXTOS = {
  es: {
    titulo: ['¿Tu web parece hecha por', 'IA?'],
    sub: 'Pega una dirección. Te marco sobre la propia web qué la delata y cómo cambiarlo.',
    etiqueta: 'Dirección de la web', ejemplo: 'tuweb.com', mirar: 'Mirar',
    prueba: 'O prueba con', demoIA: 'una hecha con IA', demoHumana: 'una hecha a mano',
    recientes: 'Últimas que has mirado', todas: 'Mirar otra', abrir: 'Abrir', otra: 'Volver a mirar', informe: 'Ver informe',
    pruebas: 'Prueba', indicios: 'Indicios', escrito: 'En el texto y el código', humano: 'Hecho con oficio',
    nada: 'Nada que marcar', nadaSub: 'No significa que se haya hecho a mano: solo que no he visto las señales típicas.',
    comoSeArregla: 'Cómo arreglarlo', enTuWeb: 'En la web', pesa: { alta: 'Delata mucho', media: 'Delata bastante', baja: 'Delata un poco' }, anterior: 'Señal anterior', siguiente: 'Señal siguiente', cerrar: 'Cerrar y ver la web entera',
    parece: 'Parece hecha con IA', aMano: 'A mano', conIA: 'Con IA', van: (n) => (n === 1 ? '1 señal' : `${n} señales`), noContar: 'No contar', contar: 'Volver a contar', entera: 'Ver entera', volver: 'Volver a la señal',
    rastro: (g) => `Huella clara de IA: lleva el rastro de ${g}.`,
    pasos: { abriendo: 'Abrir la web', capturando: 'Hacerle una foto', leyendo: 'Leer diseño, textos y código', analizando: 'Buscar señales', recorriendo: 'Recorrerla entera', recortando: 'Preparar las pruebas' },
    mirando: 'Mirando', cancelar: 'Cancelar',
    noSePudo: 'No he podido mirarla',
    motivos: {
      vacia: 'La página ha llegado vacía, así que no hay nada que valorar.',
      bloqueada: 'La web no deja entrar a programas como este y ha enseñado un aviso en su lugar.',
      http: (n) => (n === '404' ? 'Esa página no existe (error 404). Revisa la dirección.' : n === '403' ? 'La web no deja entrar a programas como este (error 403).' : `La web ha contestado con un error (${n}).`),
    },
    sinNota: 'Por eso no hay nota: inventarla sería engañarte.', reintentar: 'Probar otra vez',
    fallos: { APAGADO: 'NotByHand está apagado. Vuelve a abrirlo.', nombre: 'No encuentro esa web. Revisa la dirección.', tarda: 'La web tarda demasiado en contestar. Prueba dentro de un rato.', conexion: 'No consigo conectar con esa web.', navegador: 'Necesito Chrome o Edge instalado para abrir la web.', mal: 'Eso no parece una dirección web.', otro: 'Algo ha fallado al abrir la web. Prueba otra vez.' },
    nota: 'Cuánto se parece a una web hecha con IA, sumando las señales que se ven',
    aviso: 'Es orientativo: nadie puede asegurar cómo se hizo una web.',
  },
  en: {
    titulo: ['Does your site look made by', 'AI?'],
    sub: 'Paste an address. I mark what gives it away on the page itself, and how to change it.',
    etiqueta: 'Website address', ejemplo: 'yoursite.com', mirar: 'Look',
    prueba: 'Or try', demoIA: 'one made with AI', demoHumana: 'one made by hand',
    recientes: 'Recently looked at', todas: 'Another site', abrir: 'Open', otra: 'Look again', informe: 'See report',
    pruebas: 'Proof', indicios: 'Clues', escrito: 'In the copy and code', humano: 'Made with craft',
    nada: 'Nothing to mark', nadaSub: 'That doesn’t mean it was made by hand: only that I saw none of the usual signs.',
    comoSeArregla: 'How to fix it', enTuWeb: 'On the site', pesa: { alta: 'Gives it away a lot', media: 'Gives it away quite a bit', baja: 'Gives it away a little' }, anterior: 'Previous sign', siguiente: 'Next sign', cerrar: 'Close and see the whole site',
    parece: 'Looks made with AI', aMano: 'By hand', conIA: 'With AI', van: (n) => (n === 1 ? '1 sign' : `${n} signs`), noContar: 'Don’t count', contar: 'Count again', entera: 'See all', volver: 'Back to the sign',
    rastro: (g) => `Clear AI fingerprint: it carries traces of ${g}.`,
    pasos: { abriendo: 'Open the site', capturando: 'Take a picture', leyendo: 'Read design, copy and code', analizando: 'Look for signs', recorriendo: 'Go through the whole page', recortando: 'Prepare the evidence' },
    mirando: 'Looking at', cancelar: 'Cancel',
    noSePudo: 'I couldn’t look at it',
    motivos: {
      vacia: 'The page came back empty, so there is nothing to judge.',
      bloqueada: 'The site keeps programs like this out and showed a notice instead.',
      http: (n) => (n === '404' ? 'That page doesn’t exist (error 404). Check the address.' : n === '403' ? 'The site keeps programs like this out (error 403).' : `The site answered with an error (${n}).`),
    },
    sinNota: 'That’s why there is no score: making one up would mislead you.', reintentar: 'Try again',
    fallos: { APAGADO: 'NotByHand is off. Open it again.', nombre: 'I can’t find that site. Check the address.', tarda: 'The site is taking too long. Try again in a while.', conexion: 'I can’t connect to that site.', navegador: 'I need Chrome or Edge installed to open the site.', mal: 'That doesn’t look like a web address.', otro: 'Something failed while opening the site. Try again.' },
    nota: 'How much it looks like an AI-made site, adding up the visible signs',
    aviso: 'This is a guide: nobody can be sure how a site was made.',
  },
};

/** Los errores del navegador, contados en una frase. */
export function fallo(mensaje, t) {
  const m = String(mensaje);
  if (m === 'APAGADO') return t.fallos.APAGADO;
  if (/NAME_NOT_RESOLVED|ADDRESS_UNREACHABLE/.test(m)) return t.fallos.nombre;
  if (/timeout|TIMED_OUT/i.test(m)) return t.fallos.tarda;
  if (/net::ERR/.test(m)) return t.fallos.conexion;
  if (/Chrome o Edge/.test(m)) return t.fallos.navegador;
  if (/url|dirección|direccion/i.test(m)) return t.fallos.mal;
  return t.fallos.otro;
}
