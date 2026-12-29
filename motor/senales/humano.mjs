// Contra-señales de oficio humano: solo pruebas tangibles del mundo real (fotografía propia y dirección/teléfono/CIF verificables).
// No suma puntos por fondo claro, CSS limpio, política de privacidad ni fuentes poco comunes (fáciles de generar por IA).

const RX_DIRECCION_FISICA =
  /\b(?:calle|c\/|avda\.?|avenida|plaza|paseo|pol[ií]gono|ctra\.?|carretera)\s+[a-záéíóúñü]{2,}(?:\s+[a-záéíóúñü.]+){0,4}[,\s]+(?:n[º°.]?\s*)?\d{1,4}\b/i;

const RX_TELEFONO =
  /(?:(?:\+\d{1,3}[\s.-]?)?(?<!\d)[6789]\d{2}[\s.-]\d{3}[\s.-]\d{3}(?!\d)|(?:\+\d{1,3}[\s.-]?)?(?<!\d)[6789]\d{2}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2}(?!\d))/;

const RX_CIF_NIF = /\b(?:[A-HJ-NP-SUVW]\d{7}[0-9A-J]|\d{8}[A-HJ-NP-TV-Z])\b/;

export function detectarHumano(datos) {
  const signos = [];

  // 1. Fotografía real propia con cero enlaces a stock
  if ((datos.realLocalImgsCount || 0) >= 2 && (datos.stockImgs?.length || 0) === 0) {
    signos.push({
      id: 'oficio-fotografia',
      credito: 10,
      cita: `${datos.realLocalImgsCount} imgs`,
      titulo: {
        en: `Real self-hosted imagery (${datos.realLocalImgsCount} photos, zero stock links)`,
        es: `Fotografía real propia (${datos.realLocalImgsCount} imágenes, cero stock)`,
      },
    });
  }

  // 2. Datos físicos concretos del negocio (dirección postal con número, teléfono real o CIF/NIF)
  const texto = datos.textoVisible || '';
  if (RX_DIRECCION_FISICA.test(texto) || RX_TELEFONO.test(texto) || RX_CIF_NIF.test(texto)) {
    signos.push({
      id: 'oficio-datos-reales',
      credito: 8,
      titulo: {
        en: 'Concrete real-world business details (street address, phone or tax ID)',
        es: 'Datos reales de negocio (dirección física, teléfono o CIF/NIF)',
      },
    });
  }

  return signos;
}
