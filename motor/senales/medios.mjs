// Área 5: Medios e iconos (inundación de iconos Lucide 24x24, cajitas con icono tintado, stock de Unsplash, cero fotografía real)

export function detectarMedios(datos) {
  const senales = [];

  // 1. Inundación de iconos 24x24 stroke=2 (Lucide / Heroicons dump)
  if (datos.svgsIcono24 >= 8) {
    senales.push({
      id: 'inundacion-iconos-lucide',
      area: 'medios',
      peso: 12,
      gravedad: datos.svgsIcono24 >= 14 ? 'alta' : 'media',
      donde: 'svg[viewBox="0 0 24 24"]',
      cita: `${datos.svgsIcono24} × SVG 24×24`,
      titulo: {
        en: 'Lucide / Heroicons 24×24 inline icon flood',
        es: 'Inundación de iconos genéricos 24×24 (Lucide / Heroicons)',
      },
      quePasa: {
        en: `Found ${datos.svgsIcono24} uniform 24×24 line icons across the page.`,
        es: `Hay ${datos.svgsIcono24} iconos de línea idénticos de 24×24 repartidos por la página.`,
      },
      porQue: {
        en: 'AI UI generators (v0, Lovable, Bolt, Claude) import lucide-react on autopilot and stick a tiny line icon on every card, bullet and heading.',
        es: 'Los generadores de IA (v0, Lovable, Bolt, Claude) tiran de lucide-react en automático y pegan un iconito de línea en cada tarjeta y lista.',
      },
      comoArreglar: {
        en: 'Keep only icons that clarify an action, or commission/draw a small bespoke set that matches your brand.',
        es: 'Deja solo los iconos que de verdad ayuden a entender una acción, o dibuja pocos con el estilo propio de tu marca.',
      },
    });
  }

  // 2. Cajitas cuadradas tintadas con icono dentro (clásico feature card de IA)
  if (datos.cajasIcono.length >= 3) {
    const c = datos.cajasIcono[0];
    senales.push({
      id: 'cajitas-icono-tintadas',
      area: 'medios',
      peso: 10,
      gravedad: 'media',
      rect: c.rect,
      donde: c.selector,
      cita: `${datos.cajasIcono.length} icon boxes`,
      titulo: {
        en: 'Repeated tinted rounded-square icon boxes',
        es: 'Repetición de cajitas cuadradas tintadas con icono dentro',
      },
      quePasa: {
        en: `Detected ${datos.cajasIcono.length} small tinted square containers wrapping a single SVG icon.`,
        es: `Se detectaron ${datos.cajasIcono.length} cajitas cuadradas tintadas envolviendo un icono SVG.`,
      },
      porQue: {
        en: 'The 44×44 rounded square with a soft-tinted background and centered Lucide icon is the #1 visual cliché of generated feature grids.',
        es: 'El cuadradito de 44×44 con fondo suave y un icono Lucide centrado es el cliché visual nº 1 de las tarjetas generadas por IA.',
      },
      comoArreglar: {
        en: 'Drop the icon boxes and show the actual product, real photography or clean typographic numbering.',
        es: 'Quita las cajitas de icono y enseña el producto real, fotografía auténtica o numeración tipográfica limpia.',
      },
    });
  }

  // 3. Fotos de relleno de Unsplash / Pexels / Picsum
  if (datos.stockImgs.length >= 2) {
    const s = datos.stockImgs[0];
    senales.push({
      id: 'fotos-stock-unsplash',
      area: 'medios',
      peso: 11,
      gravedad: 'media',
      rect: s.rect,
      donde: 'img[src*="unsplash"]',
      cita: `${datos.stockImgs.length} stock URLs`,
      titulo: {
        en: 'Placeholder Unsplash / Pexels stock URLs',
        es: 'Fotos de relleno enlazadas directamente a Unsplash / Pexels',
      },
      quePasa: {
        en: `Found ${datos.stockImgs.length} images hotlinked from Unsplash, Pexels or Picsum.`,
        es: `Hay ${datos.stockImgs.length} imágenes enlazadas directamente desde Unsplash, Pexels o Picsum.`,
      },
      porQue: {
        en: 'AI prototypes hotlink stock photo URLs to fill cards and avatars without real client material.',
        es: 'Los prototipos hechos con IA meten URLs de stock para rellenar huecos y avatares cuando no hay material real del negocio.',
      },
      comoArreglar: {
        en: 'Shoot or gather real photos of the business, team or product and host them on your own domain.',
        es: 'Usa fotografías reales del negocio, el equipo o el producto y sírvelas desde tu propio dominio.',
      },
    });
  }

  // 4. Web larga sin ninguna fotografía real
  if (datos.alturaDocumento > 1800 && datos.realLocalImgsCount === 0 && datos.imgsTotal === 0 && datos.svgsIcono24 >= 4) {
    senales.push({
      id: 'sin-fotografia-real',
      area: 'medios',
      peso: 8,
      gravedad: 'baja',
      donde: 'body',
      titulo: {
        en: 'Long landing page with zero real photographs',
        es: 'Landing larga sin una sola fotografía real',
      },
      quePasa: {
        en: `Page is ${datos.alturaDocumento}px tall with ${datos.svgsIcono24} line icons and zero <img> photographs.`,
        es: `La página mide ${datos.alturaDocumento}px de alto con ${datos.svgsIcono24} iconos de línea y ninguna fotografía <img>.`,
      },
      porQue: {
        en: 'Text-and-icon-only landings happen when an AI generates the entire site without access to real visual assets.',
        es: 'Las webs hechas solo de texto e iconos aparecen cuando la IA monta toda la página sin fotos ni capturas reales.',
      },
      comoArreglar: {
        en: 'Add real product screenshots, work samples or genuine photography so visitors see something tangible.',
        es: 'Incluye capturas reales del producto, trabajos propios o fotografía auténtica para dar credibilidad.',
      },
    });
  }

  return senales;
}
