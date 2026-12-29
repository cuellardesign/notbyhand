import { capturarPagina, normalizarUrl } from './navegador.mjs';
import { detectarPaleta } from './senales/paleta.mjs';
import { detectarTipografia } from './senales/tipografia.mjs';
import { detectarComposicion } from './senales/composicion.mjs';
import { detectarTexto } from './senales/texto.mjs';
import { detectarMedios } from './senales/medios.mjs';
import { detectarCodigo } from './senales/codigo.mjs';
import { detectarHumano } from './senales/humano.mjs';
import { calcularPuntuacion, puntuacionNoAnalizable } from './puntuacion.mjs';

const RX_PAGINA_BLOQUEADA =
  /\b(403 forbidden|404 not found|access denied|request blocked|just a moment|checking your browser|enable javascript and cookies|verify you are human|attention required|bot protection|ddos protection)\b/i;

export function motivoNoAnalizable(datos, status = 200) {
  if (typeof status === 'number' && status >= 400) {
    return `http-${status}`;
  }
  const palabras = datos?.palabras || 0;
  const texto = `${datos?.title || ''} ${datos?.textoVisible || ''}`.trim();

  if (palabras < 120 && RX_PAGINA_BLOQUEADA.test(texto)) {
    return 'bloqueada';
  }
  if (
    palabras < 10 &&
    (datos?.encabezados?.length || 0) === 0 &&
    (datos?.realLocalImgsCount || 0) === 0 &&
    (datos?.imgsTotal || 0) === 0
  ) {
    return 'vacia';
  }
  return null;
}

export function evaluarDatos(datos, descartadas = [], { status = 200 } = {}) {
  const motivo = motivoNoAnalizable(datos, status);
  if (motivo) {
    return {
      senales: [],
      signosHumanos: [],
      puntuacion: puntuacionNoAnalizable(motivo),
    };
  }

  const senales = [
    ...detectarPaleta(datos),
    ...detectarTipografia(datos),
    ...detectarComposicion(datos),
    ...detectarTexto(datos),
    ...detectarMedios(datos),
    ...detectarCodigo(datos),
  ];
  const signosHumanos = detectarHumano(datos);
  const puntuacion = calcularPuntuacion(senales, signosHumanos, descartadas);
  return { senales, signosHumanos, puntuacion };
}

export async function analizarUrl(entradaUrl, { onPaso = () => {}, recortarEvidencias = true } = {}) {
  const url = normalizarUrl(entradaUrl);
  const sesion = await capturarPagina(url, { onPaso });

  try {
    onPaso('analizando');
    const { senales, signosHumanos, puntuacion } = evaluarDatos(sesion.datos, [], { status: sesion.status });

    let capturaEntera = null;
    if (recortarEvidencias && !puntuacion.noAnalizable) {
      onPaso('recorriendo');
      capturaEntera = await sesion.capturarEntera(senales, (trozo) => onPaso('recorriendo', null, { ...trozo, senales }));
      onPaso('recortando');
      let recortesHechos = 0;
      for (const s of senales) {
        if (s.rect && recortesHechos < 8) {
          const img = await sesion.recortar(s.rect);
          if (img) {
            s.recorte = img;
            recortesHechos++;
          }
        }
      }
    }

    const host = (() => {
      try { return new URL(sesion.datos.urlFinal).hostname.replace(/^www\./, ''); }
      catch { return entradaUrl; }
    })();

    return {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fecha: new Date().toISOString(),
      url: sesion.datos.urlFinal,
      host,
      titulo: sesion.datos.title || host,
      status: sesion.status,
      capturaHero: sesion.capturaHero,
      capturaEntera,
      resumenTecnico: {
        palabras: sesion.datos.palabras,
        fuentes: sesion.datos.fuentesCargadas.slice(0, 6),
        svgsIcono24: sesion.datos.svgsIcono24,
        fotosReales: sesion.datos.realLocalImgsCount,
        mediaClases: sesion.datos.mediaClasesPorElemento,
      },
      senales,
      signosHumanos,
      puntuacion,
      descartadas: [],
    };
  } finally {
    await sesion.cerrar();
  }
}
